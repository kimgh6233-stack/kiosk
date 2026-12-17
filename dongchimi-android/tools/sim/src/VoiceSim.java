import android.app.Activity;
import android.view.View;
import com.dongchimi.app.Commands;
import com.dongchimi.app.VoiceActivity;
import java.lang.reflect.Method;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.shadows.ShadowLooper;

/** 말하기 창 (피클): 음성 인식이 없는 기기, 마이크 거부, 위험 명령 확인 창이 깨지지 않는지. */
@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = 36, qualifiers = "w390dp-h844dp-port-xxhdpi")
public class VoiceSim {

    @Test
    public void noRecognizer() throws Exception {
        Shadows.shadowOf(RuntimeEnvironment.getApplication()).grantPermissions(android.Manifest.permission.RECORD_AUDIO);
        ActivityController<VoiceActivity> ac = Robolectric.buildActivity(VoiceActivity.class).setup();
        ShadowLooper.idleMainLooper(1500, TimeUnit.MILLISECONDS);
        shot(ac.get(), "voice-1no-recognizer");
        ShadowLooper.idleMainLooper(15000, TimeUnit.MILLISECONDS);   // 가만두면 저절로 닫히는지
        ScreenSim.report("말하기 창(인식기 없음) 15초 뒤 닫힘: " + ac.get().isFinishing());
        ac.pause().stop().destroy();
    }

    @Test
    public void riskyConfirm() throws Exception {
        Shadows.shadowOf(RuntimeEnvironment.getApplication()).grantPermissions(android.Manifest.permission.RECORD_AUDIO);
        ActivityController<VoiceActivity> ac = Robolectric.buildActivity(VoiceActivity.class).setup();
        ShadowLooper.idleMainLooper();
        Commands.Result r = Commands.handle(ac.get(), "카카오톡으로 엄마한테 메시지 보내줘");
        Method m = VoiceActivity.class.getDeclaredMethod("confirmRisky", Commands.Result.class);
        m.setAccessible(true);
        m.invoke(ac.get(), r);
        ShadowLooper.idleMainLooper();
        ScreenSim.dialog("voice-2risky");
        ac.pause().stop().destroy();
    }

    @Test
    public void micDenied() throws Exception {
        ActivityController<VoiceActivity> ac = Robolectric.buildActivity(VoiceActivity.class).setup();
        ShadowLooper.idleMainLooper(800, TimeUnit.MILLISECONDS);
        ScreenSim.report("마이크 권한 요청: " + (Shadows.shadowOf(ac.get()).getLastRequestedPermission() != null));
        ac.get().onRequestPermissionsResult(Shadows.shadowOf(ac.get()).getLastRequestedPermission() == null ? 0
                        : Shadows.shadowOf(ac.get()).getLastRequestedPermission().requestCode,
                new String[]{android.Manifest.permission.RECORD_AUDIO}, new int[]{-1});
        ShadowLooper.idleMainLooper(1000, TimeUnit.MILLISECONDS);
        shot(ac.get(), "voice-3mic-denied");
        ac.pause().stop().destroy();
    }

    static void shot(Activity a, String name) throws Exception {
        View root = a.getWindow().getDecorView();
        ScreenSim.draw(root, name, root.getWidth(), root.getHeight(), 0);
        ScreenSim.check(root, name);
    }
}
