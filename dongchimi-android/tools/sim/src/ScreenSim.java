import android.app.Activity;
import android.app.AlertDialog;
import android.app.Dialog;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Rect;
import android.text.Layout;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.ScrollView;
import android.widget.TextView;
import com.dongchimi.app.CharacterStore;
import com.dongchimi.app.MainActivity;
import com.dongchimi.app.Names;
import java.io.FileOutputStream;
import java.io.PrintWriter;
import java.util.ArrayList;
import java.util.List;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.shadows.ShadowDialog;
import org.robolectric.shadows.ShadowLooper;

/** 설정 화면을 여러 기기 크기로 그려 보고, 글자 잘림·겹침·화면 밖 넘침을 자동으로 찾는다. */
@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = 36)
public class ScreenSim {
    static final String OUT = System.getProperty("out");
    static final String[][] DEVICES = {
            {"phone", "w390dp-h844dp-port-xxhdpi"},
            {"tab-land", "w1280dp-h800dp-land-hdpi"},
            {"tab-port", "w800dp-h1280dp-port-hdpi"},
            {"small", "w360dp-h640dp-port-xhdpi"},
    };
    static PrintWriter log;

    static synchronized void report(String s) {
        try {
            if (log == null) log = new PrintWriter(new FileOutputStream(OUT + "/screen-report.txt", true), true);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
        log.println(s);
        System.out.println(s);
    }

    @Test
    public void allDevices() throws Exception {
        for (String[] d : DEVICES) {
            RuntimeEnvironment.setQualifiers(d[1]);
            runFresh(d[0]);
            runNamed(d[0]);
        }
    }

    private void runFresh(String dev) throws Exception {
        Activity a = Robolectric.buildActivity(MainActivity.class).setup().get();
        capture(a, dev + "-1fresh");
        a.finish();
    }

    private void runNamed(String dev) throws Exception {
        Activity seed = Robolectric.buildActivity(MainActivity.class).setup().get();
        Names.set(seed, "콩이");
        CharacterStore.saveAssignment(seed, "1990-05-05", CharacterStore.assign("1990-05-05"));
        seed.finish();
        Activity a = Robolectric.buildActivity(MainActivity.class).setup().get();
        capture(a, dev + "-2named");
        // 대화창: 이름 짓기, 캐릭터 둘러보기, 접근성 동의
        clickButtonStartingWith(a, "이름 짓기");
        dialog(dev + "-3name");
        clickButtonStartingWith(a, "캐릭터");
        dialog(dev + "-4gallery");
        clickButtonStartingWith(a, "아이콘 놀이터 켜기");
        dialog(dev + "-5consent");
        Names.set(a, "딸기");
        a.finish();
    }

    static void clickButtonStartingWith(Activity a, String prefix) {
        List<View> all = new ArrayList<View>();
        collect(a.getWindow().getDecorView(), all);
        for (View v : all) {
            if (v instanceof Button && ((Button) v).getText().toString().startsWith(prefix)) {
                v.performClick();
                ShadowLooper.idleMainLooper();
                return;
            }
        }
        report("!! 버튼 없음: " + prefix);
    }

    static void dialog(String name) throws Exception {
        Dialog d = ShadowDialog.getLatestDialog();
        if (d == null || !d.isShowing()) {
            report("!! 대화창 안 뜸: " + name);
            return;
        }
        View root = d.getWindow().getDecorView();
        draw(root, name, root.getWidth(), root.getHeight(), 0);
        check(root, name);
        d.dismiss();
        ShadowLooper.idleMainLooper();
    }

    static void capture(Activity a, String name) throws Exception {
        ShadowLooper.idleMainLooper();
        View decor = a.getWindow().getDecorView();
        ScrollView sv = findScroll(decor);
        View col = sv.getChildAt(0);
        // 스크롤 안 전체 길이를 한 장으로
        int w = decor.getWidth();
        int h = col.getHeight() + sv.getPaddingTop() + sv.getPaddingBottom();
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        c.drawColor(Color.rgb(251, 247, 240));
        c.translate(col.getLeft() + sv.getPaddingLeft(), sv.getPaddingTop());
        col.draw(c);
        save(b, name);
        check(col, name);
        if (col.getRight() > w || col.getLeft() < 0) report("!! " + name + " 단이 화면 밖으로 나감 " + col.getLeft() + ".." + col.getRight() + " / " + w);
    }

    static void draw(View v, String name, int w, int h, int y0) throws Exception {
        if (w <= 0 || h <= 0) {
            report("!! " + name + " 크기 0");
            return;
        }
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        c.drawColor(Color.rgb(120, 120, 120));
        v.draw(c);
        save(b, name);
    }

    static void save(Bitmap b, String name) throws Exception {
        try (FileOutputStream o = new FileOutputStream(OUT + "/" + name + ".png")) {
            b.compress(Bitmap.CompressFormat.PNG, 100, o);
        }
        report("그림 " + name + " " + b.getWidth() + "x" + b.getHeight());
    }

    /** 글자 잘림(말줄임), 버튼 글자 두 줄, 글자가 자기 칸 밖으로 넘침, 형제끼리 겹침. */
    static void check(View root, String name) {
        List<View> all = new ArrayList<View>();
        collect(root, all);
        for (View v : all) {
            if (!(v instanceof TextView) || v.getVisibility() != View.VISIBLE) continue;
            TextView t = (TextView) v;
            Layout l = t.getLayout();
            String txt = t.getText().toString().replace("\n", " ");
            if (txt.isEmpty() || l == null) continue;
            String shortTxt = txt.length() > 24 ? txt.substring(0, 24) + "…" : txt;
            for (int i = 0; i < l.getLineCount(); i++) {
                if (l.getEllipsisCount(i) > 0) report("!! " + name + " 말줄임: " + shortTxt);
                int le = l.getLineEnd(i);
                boolean trailingSpace = le > 0 && Character.isWhitespace(l.getText().charAt(le - 1));
                if (!trailingSpace && l.getLineWidth(i) > t.getWidth() - t.getPaddingLeft() - t.getPaddingRight() + 2)
                    report("!! " + name + " 가로 넘침: " + shortTxt + " (" + (int) l.getLineWidth(i) + ">" + (t.getWidth() - t.getPaddingLeft() - t.getPaddingRight()) + ")");
            }
            if (v instanceof Button && l.getLineCount() > 1) report("!! " + name + " 버튼 두 줄: " + shortTxt);
            int needH = l.getHeight() + t.getPaddingTop() + t.getPaddingBottom();
            if (needH > t.getHeight() + 2) report("!! " + name + " 세로 잘림: " + shortTxt + " (" + needH + ">" + t.getHeight() + ")");
            // 한 낱말이 두 줄로 쪼개졌는지 (줄 끝·줄 시작이 모두 한글 글자)
            CharSequence cs = l.getText();
            for (int i = 0; i + 1 < l.getLineCount(); i++) {
                int end = l.getLineEnd(i);
                if (end > 0 && end < cs.length()) {
                    int ia = end - 1, ib = end;
                    while (ia > 0 && cs.charAt(ia) == '\u2060') ia--;
                    while (ib + 1 < cs.length() && cs.charAt(ib) == '\u2060') ib++;
                    char a = cs.charAt(ia), b = cs.charAt(ib);
                    if (isHangul(a) && isHangul(b)) report("!! " + name + " 낱말 중간 줄바꿈: …" + cs.subSequence(Math.max(0, end - 4), Math.min(cs.length(), end + 3)) + "…");
                }
            }
        }
    }

    static boolean isHangul(char c) {
        return c >= 0xAC00 && c <= 0xD7A3;
    }

    static ScrollView findScroll(View v) {
        if (v instanceof ScrollView) return (ScrollView) v;
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) {
                ScrollView s = findScroll(g.getChildAt(i));
                if (s != null) return s;
            }
        }
        return null;
    }

    static void collect(View v, List<View> out) {
        out.add(v);
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) collect(g.getChildAt(i), out);
        }
    }
}
