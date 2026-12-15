import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ActivityInfo;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import com.dongchimi.app.Commands;
import java.io.FileOutputStream;
import java.io.OutputStreamWriter;
import java.io.PrintWriter;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowPackageManager;

/**
 * 말 명령 대량 점검 (피클). 흔한 앱 몇 개를 깔아 둔 가짜 기기에서 말을 넣어 보고
 * 바로 열기 / 확인 받기 / 네이버 검색 / 대답 이 맞게 나오는지 본다.
 * 기대값: O=바로 열기, C=확인 받기, N=네이버 검색, R=대답만, H=숨기, *=무엇이든 예외만 없으면 됨
 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 36)
public class CommandSim {
    static final String OUT = System.getProperty("out", ".");

    static final String[][] CASES = {
            {"카카오톡 열어줘", "O"}, {"카톡 켜줘", "O"}, {"딸기야 카카오톡 열어", "O"}, {"카카오톡", "O"},
            {"유튜브 틀어줘", "O"}, {"쿠팡 열어 줘", "O"}, {"쿠팡 주문 내역 보여줘", "O"},
            {"설정 열어줘", "O"}, {"카메라 켜줘", "O"},
            {"네이버에 5627 언제 와", "N"}, {"네이버에서 오늘 날씨 검색해줘", "N"}, {"네이버 5627번 버스", "N"},
            {"네이버에 송금 방법 알려줘", "N"}, {"송금 수수료 검색해줘", "N"}, {"네이버페이로 결제해줘", "C"},
            {"결제 내역 보여줘", "*"}, {"보낸 메시지 보여줘", "*"}, {"주문해줘", "C"}, {"카톡 지워줘", "C"},
            {"카카오톡으로 엄마한테 메시지 보내줘", "C"}, {"토스로 만원 송금해줘", "C"}, {"사진 삭제해줘", "C"},
            {"쿠팡에서 결제해줘", "C"}, {"보내기 눌러줘", "C"}, {"카톡 보내 줘", "C"},
            {"안녕", "R"}, {"딸기야", "R"}, {"고마워", "R"},
            {"숨어", "*"}, {"", "*"}, {"   ", "*"}, {"ㅋㅋㅋ", "*"}, {"인스타그램 열어줘", "*"},
            {"이름은 콩이야", "*"}, {"아무 말이나 길게 해 보는 중인데 이건 명령이 아니에요 그냥 수다예요", "*"},
            {"😀 열어줘", "*"}, {"네이버에", "*"}, {"열어줘", "*"},
    };

    @Test
    public void commands() throws Exception {
        Context c = RuntimeEnvironment.getApplication();
        ShadowPackageManager spm = Shadows.shadowOf(c.getPackageManager());
        install(spm, "com.kakao.talk", "카카오톡");
        install(spm, "com.google.android.youtube", "YouTube");
        install(spm, "com.nhn.android.search", "네이버");
        install(spm, "com.coupang.mobile", "쿠팡");
        install(spm, "viva.republica.toss", "토스");

        PrintWriter rep = new PrintWriter(new OutputStreamWriter(new FileOutputStream(OUT + "/command-report.txt"), "UTF-8"), true);
        int bad = 0;
        for (String[] cs : CASES) {
            String got;
            Commands.Result r;
            try {
                r = Commands.handle(c, cs[0]);
            } catch (Throwable t) {
                rep.println("!! 예외 \"" + cs[0] + "\" → " + t);
                bad++;
                continue;
            }
            if (r.needsConfirm) got = "C";
            else if (r.hide) got = "H";
            else if (r.launchIntent != null && "네이버 검색".equals(r.appName)) got = "N";
            else if (r.launchIntent != null) got = "O";
            else got = "R";
            boolean ok = cs[1].equals("*") || cs[1].equals(got);
            if (!ok) bad++;
            String target = r.launchIntent == null ? "" : (r.launchIntent.getPackage() != null ? r.launchIntent.getPackage()
                    : r.launchIntent.getComponent() != null ? r.launchIntent.getComponent().getPackageName()
                    : String.valueOf(r.launchIntent.getAction()) + " " + r.launchIntent.getData());
            rep.println((ok ? "   " : "!! ") + "\"" + cs[0] + "\" 기대 " + cs[1] + " / 결과 " + got
                    + (r.appName != null ? " · " + r.appName : "") + (target.isEmpty() ? "" : " · " + target)
                    + (r.reply != null ? " · 대답: " + r.reply : ""));
        }
        rep.println(bad == 0 ? "CommandSim: 문제 없음" : "CommandSim: 문제 " + bad + "건");
        rep.close();
    }

    static void install(ShadowPackageManager spm, String pkg, String label) {
        PackageInfo pi = new PackageInfo();
        pi.packageName = pkg;
        pi.applicationInfo = new ApplicationInfo();
        pi.applicationInfo.packageName = pkg;
        pi.applicationInfo.nonLocalizedLabel = label;
        spm.installPackage(pi);
        ComponentName cn = new ComponentName(pkg, pkg + ".Main");
        ActivityInfo ai = spm.addActivityIfNotPresent(cn);
        ai.nonLocalizedLabel = label;
        ai.applicationInfo = pi.applicationInfo;
        IntentFilter f = new IntentFilter(Intent.ACTION_MAIN);
        f.addCategory(Intent.CATEGORY_LAUNCHER);
        spm.addIntentFilterForActivity(cn, f);
    }
}
