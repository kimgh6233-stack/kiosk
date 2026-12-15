import android.content.Context;
import android.content.Intent;
import android.graphics.Rect;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.WindowManager;
import com.dongchimi.app.OverlayService;
import java.io.FileOutputStream;
import java.io.PrintWriter;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.android.controller.ServiceController;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.LooperMode;
import org.robolectric.shadows.ShadowLooper;
import org.robolectric.shadows.ShadowSettings;

/**
 * 캐릭터 자율 행동 시뮬레이션 (피클 점검).
 * 가짜 홈 화면 아이콘 배치를 주고, 시드 5개 × 30분씩 0.5초 간격으로 돌려 본다.
 * 확인: 화면 밖으로 나감 / 아이콘을 오래 가림 / 오래 멈춤 / 잘못된 자리에 앉음 / 예외.
 */
@RunWith(RobolectricTestRunner.class)
@LooperMode(LooperMode.Mode.PAUSED)
@Config(sdk = 36, qualifiers = "w390dp-h844dp-port-xxhdpi")
public class PetSim {
    static final String OUT = System.getProperty("out", ".");
    static final int STEP_MS = 500;
    static final int MINUTES = 30;

    @Test
    public void wander() throws Exception {
        run("폰", true);
    }

    @Test
    @Config(qualifiers = "w1280dp-h800dp-land-hdpi")
    public void wanderTabletLand() throws Exception {
        run("패드 가로", true);
    }

    @Test
    @Config(qualifiers = "w800dp-h1280dp-port-hdpi")
    public void wanderTabletPort() throws Exception {
        run("패드 세로", true);
    }

    @Test
    @Config(qualifiers = "w360dp-h640dp-port-xhdpi")
    public void wanderNoScanSmall() throws Exception {
        run("작은 폰·아이콘 놀이터 끔", false);
    }

    void run(String tag, boolean scan) throws Exception {
        PrintWriter rep = new PrintWriter(new java.io.OutputStreamWriter(new FileOutputStream(OUT + "/pet-report.txt", true), "UTF-8"), true);
        PrintWriter trail = new PrintWriter(new java.io.OutputStreamWriter(new FileOutputStream(OUT + "/pet-trail-" + tag.replace(' ', '_').replace('·', '_') + ".csv"), "UTF-8"), true);
        Context c = RuntimeEnvironment.getApplication();
        ShadowSettings.setCanDrawOverlays(true);
        DisplayMetrics dm = c.getResources().getDisplayMetrics();
        float d = dm.density;
        int W = dm.widthPixels, H = dm.heightPixels;

        // 가짜 홈 화면: 4칸 × 5줄 + 아래 독 4칸 (갤럭시 기본 배치와 비슷하게)
        List<Rect> icons = new ArrayList<Rect>();
        int cols = W / d > 700 ? 6 : 4, rows = H / d > 700 ? 5 : 4;
        int cell = W / cols, iconPx = Math.round(56 * d);
        int rowH = Math.round(Math.min(110, (H / d - 260) / rows) * d);
        for (int r = 0; r < rows; r++) {
            for (int col = 0; col < cols; col++) {
                if ((r * cols + col) % 7 == 3) continue;   // 빈칸도 몇 개
                int cx = col * cell + cell / 2, cy = Math.round(140 * d) + r * rowH;
                icons.add(new Rect(cx - iconPx / 2, cy - iconPx / 2, cx + iconPx / 2, cy + iconPx / 2));
            }
        }
        for (int col = 0; col < cols; col++) {
            int cx = col * cell + cell / 2, cy = H - Math.round(70 * d);
            icons.add(new Rect(cx - iconPx / 2, cy - iconPx / 2, cx + iconPx / 2, cy + iconPx / 2));
        }
        setStatic("com.dongchimi.app.IconScanner", "simBlocks", scan ? icons : null);
        rep.println("── " + tag + (scan ? "" : " (아이콘 자리를 모름: 짐작 배치로 놂)") + " ──");
        trail.println("W,H," + W + "," + H + "," + d);
        for (Rect b : icons) trail.println("icon," + b.left + "," + b.top + "," + b.right + "," + b.bottom);

        int totalIssues = 0;
        for (int seed = 1; seed <= 5; seed++) {
            ServiceController<OverlayService> sc = Robolectric.buildService(OverlayService.class, new Intent());
            OverlayService s = sc.create().startCommand(0, 1).get();
            setField(s, "random", new Random(seed));
            Method covers = OverlayService.class.getDeclaredMethod("coversIcon", int.class, int.class, Rect.class);
            covers.setAccessible(true);
            if (seed == 1 && scan) {
                Method cp = OverlayService.class.getDeclaredMethod("canPerch", Rect.class);
                cp.setAccessible(true);
                StringBuilder ok = new StringBuilder("앉을 수 있는 아이콘: ");
                int n = 0;
                for (int k = 0; k < icons.size(); k++) if ((Boolean) cp.invoke(s, icons.get(k))) { ok.append(k).append(' '); n++; }
                rep.println(ok + "(" + n + "/" + icons.size() + ")");
            }
            int petW = Math.round(96 * d), petH = Math.round(166 * d);

            int out = 0, badPerch = 0, maxCoverMs = 0, coverMs = 0, maxStillMs = 0, stillMs = 0, moves = 0, perchTicks = 0, coverTicks = 0, playTicks = 0;
            int lastX = Integer.MIN_VALUE, lastY = Integer.MIN_VALUE;
            int steps = MINUTES * 60 * 1000 / STEP_MS;
            for (int i = 0; i < steps; i++) {
                ShadowLooper.idleMainLooper(STEP_MS, java.util.concurrent.TimeUnit.MILLISECONDS);
                WindowManager.LayoutParams p = (WindowManager.LayoutParams) getField(s, "params");
                Rect perch = (Rect) getField(s, "perch");
                boolean moving = (Boolean) getField(s, "moving");
                boolean acting = (Boolean) getField(s, "acting");
                int x = p.x, y = p.y;
                if (x < 0 || y < 0 || x + petW > W + 1 || y + petH > H + 1) out++;
                if (perch != null) {
                    perchTicks++;
                    if (scan && !icons.contains(perch)) badPerch++;
                }
                boolean cov = scan && perch == null && !moving && !acting && (Boolean) covers.invoke(s, x, y, null);
                if (scan && perch == null && !moving && acting && (Boolean) covers.invoke(s, x, y, null)) playTicks++;
                if (cov) {
                    coverMs += STEP_MS;
                    coverTicks++;
                    maxCoverMs = Math.max(maxCoverMs, coverMs);
                } else coverMs = 0;
                if (x == lastX && y == lastY) {
                    stillMs += STEP_MS;
                    maxStillMs = Math.max(maxStillMs, stillMs);
                } else {
                    if (lastX != Integer.MIN_VALUE) moves++;
                    stillMs = 0;
                }
                lastX = x;
                lastY = y;
                if (seed == 1 && i % 2 == 0) trail.println("p," + x + "," + y + "," + (perch != null ? 1 : 0) + "," + (cov ? 1 : 0));
            }
            sc.destroy();
            int issues = 0;
            StringBuilder b = new StringBuilder();
            b.append("seed ").append(seed).append(" · ").append(MINUTES).append("분: 움직인 칸 ").append(moves)
                    .append(", 아이콘 위에 앉은 시간 ").append(perchTicks * STEP_MS / 1000).append("초")
                    .append(", 톡톡 놀며 잠깐 겹침 ").append(playTicks * STEP_MS / 1000).append("초")
                    .append(", 쉬면서 가린 시간 합 ").append(coverTicks * STEP_MS / 1000).append("초")
                    .append(", 가장 오래 가림 ").append(maxCoverMs / 1000).append("초")
                    .append(", 가장 오래 멈춤 ").append(maxStillMs / 1000).append("초");
            rep.println(b);
            if (out > 0) { rep.println("!! 화면 밖으로 나감 " + out + "번"); issues++; }
            if (badPerch > 0) { rep.println("!! 없는 아이콘 위에 앉음 " + badPerch + "번"); issues++; }
            if (maxCoverMs > 12000) { rep.println("!! 아이콘을 12초 넘게 가림"); issues++; }
            if (maxStillMs > 60000) { rep.println("!! 1분 넘게 멈춤"); issues++; }
            if (moves < MINUTES * 4) { rep.println("!! 거의 안 움직임"); issues++; }
            totalIssues += issues;
        }
        rep.println(totalIssues == 0 ? "PetSim(" + tag + "): 문제 없음" : "PetSim(" + tag + "): 문제 " + totalIssues + "건");
        rep.close();
        trail.close();
        setStatic("com.dongchimi.app.IconScanner", "simBlocks", null);
    }

    static Object getField(Object o, String name) throws Exception {
        Field f = o.getClass().getDeclaredField(name);
        f.setAccessible(true);
        return f.get(o);
    }

    static void setField(Object o, String name, Object v) throws Exception {
        Field f = o.getClass().getDeclaredField(name);
        f.setAccessible(true);
        f.set(o, v);
    }

    static void setStatic(String cls, String name, Object v) throws Exception {
        Field f = Class.forName(cls).getDeclaredField(name);
        f.setAccessible(true);
        f.set(null, v);
    }
}
