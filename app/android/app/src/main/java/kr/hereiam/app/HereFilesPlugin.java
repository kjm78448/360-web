package kr.hereiam.app;

import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

// 웹뷰는 파일 내려받기(blob)와 공유 기능이 없어서, 앱이 직접 휴대폰 '다운로드' 폴더에 저장함
// 웹에서: Capacitor.Plugins.HereFiles.save({name, mime, data(base64)})
@CapacitorPlugin(name = "HereFiles")
public class HereFilesPlugin extends Plugin {

    // 큰 파일(영상)은 조각으로 나눠 받음: open → append(여러 번) → close
    private final Map<String, OutputStream> open = new HashMap<>();
    private final Map<String, Uri> uris = new HashMap<>();
    private final Map<String, File> files = new HashMap<>();
    private final Map<String, String> mimes = new HashMap<>();

    private Uri target(String kind) {
        if ("video".equals(kind)) return MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
        if ("image".equals(kind)) return MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
        return MediaStore.Downloads.EXTERNAL_CONTENT_URI;
    }

    private String dir(String kind) {
        if ("video".equals(kind)) return Environment.DIRECTORY_MOVIES + "/나는여기";
        if ("image".equals(kind)) return Environment.DIRECTORY_PICTURES + "/나는여기";
        return Environment.DIRECTORY_DOWNLOADS;
    }

    @PluginMethod
    public void open(PluginCall call) {
        String name = call.getString("name", "hereiam.bin");
        String mime = call.getString("mime", "application/octet-stream");
        String kind = call.getString("kind", "file");
        String id = Long.toString(System.nanoTime());
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, dir(kind));
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri uri = getContext().getContentResolver().insert(target(kind), v);
                if (uri == null) throw new IOException("저장 위치를 만들 수 없어요");
                OutputStream o = getContext().getContentResolver().openOutputStream(uri);
                if (o == null) throw new IOException("파일을 열 수 없어요");
                open.put(id, o);
                uris.put(id, uri);
            } else {
                File f = new File(getContext().getCacheDir(), name);
                open.put(id, new FileOutputStream(f));
                files.put(id, f);
            }
            mimes.put(id, mime);
            JSObject r = new JSObject();
            r.put("id", id);
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "open failed");
        }
    }

    @PluginMethod
    public void append(PluginCall call) {
        OutputStream o = open.get(call.getString("id", ""));
        String data = call.getString("data");
        if (o == null || data == null) {
            call.reject("not open");
            return;
        }
        try {
            o.write(Base64.decode(data, Base64.DEFAULT));
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "write failed");
        }
    }

    @PluginMethod
    public void close(PluginCall call) {
        String id = call.getString("id", "");
        OutputStream o = open.remove(id);
        Uri uri = uris.remove(id);
        File f = files.remove(id);
        String mime = mimes.remove(id);
        try {
            if (o != null) o.close();
            JSObject r = new JSObject();
            if (uri != null) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                getContext().getContentResolver().update(uri, v, null, null);
                r.put("saved", true);
            } else if (f != null) {
                share(f, mime);
                r.put("saved", false);
                r.put("shared", true);
            }
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "close failed");
        }
    }

    // 앱 버전: 웹이 읽어서 새 버전 안내 여부를 정함 (build = versionCode = Actions 빌드 번호)
    @PluginMethod
    public void appInfo(PluginCall call) {
        try {
            android.content.pm.PackageInfo pi = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            JSObject r = new JSObject();
            r.put("build", Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode);
            r.put("version", pi.versionName);
            r.put("id", getContext().getPackageName());
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "appInfo failed");
        }
    }

    // 앱 나가기: 웹 화면의 아웃트로(구름 위로 올라감)가 끝나면 호출
    @PluginMethod
    public void exitApp(PluginCall call) {
        call.resolve();
        getActivity().runOnUiThread(() -> getActivity().finish());
    }

    private void share(File f, String mime) {
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType(mime);
        send.putExtra(Intent.EXTRA_STREAM, uri);
        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        Intent chooser = Intent.createChooser(send, f.getName());
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(chooser);
    }

    @PluginMethod
    public void save(PluginCall call) {
        String name = call.getString("name", "hereiam.txt");
        String mime = call.getString("mime", "text/plain");
        String data = call.getString("data");
        if (data == null) {
            call.reject("no data");
            return;
        }
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            JSObject r = new JSObject();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = getContext().getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) throw new IOException("저장 위치를 만들 수 없어요");
                try (OutputStream o = getContext().getContentResolver().openOutputStream(uri)) {
                    if (o == null) throw new IOException("파일을 열 수 없어요");
                    o.write(bytes);
                }
                r.put("saved", true);
            } else {
                // 안드로이드 9 이하: 공유 창으로 넘겨서 저장할 곳을 고르게 함
                File f = new File(getContext().getCacheDir(), name);
                try (FileOutputStream o = new FileOutputStream(f)) {
                    o.write(bytes);
                }
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType(mime);
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent chooser = Intent.createChooser(send, name);
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(chooser);
                r.put("saved", false);
                r.put("shared", true);
            }
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "save failed");
        }
    }
}
