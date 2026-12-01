package cn.shenxing.app;

import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.content.Intent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.graphics.Color;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.JavascriptInterface;
import android.widget.FrameLayout;
import android.util.AtomicFile;
import android.util.Base64;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.view.WindowInsets;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private WebView web;
    private String pendingExport, pendingImport, pendingError;
    private boolean ready, destroyed;
    private static final int EXPORT=12, IMPORT=13, SKIN_IMPORT=14, LIMIT=2000000, FILE_LIMIT=8000000;
    private String pendingSkinKey;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if(state!=null){pendingExport=state.getString("export");pendingSkinKey=state.getString("skinKey");}
        FrameLayout frame=new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(245,246,241));
        frame.setOnApplyWindowInsetsListener((v,insets)->{
            if(Build.VERSION.SDK_INT>=30){android.graphics.Insets i=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());v.setPadding(i.left,i.top,i.right,i.bottom);}
            else v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return Build.VERSION.SDK_INT>=30?WindowInsets.CONSUMED:insets.consumeSystemWindowInsets();
        });
        web=new WebView(this);frame.addView(web,new FrameLayout.LayoutParams(-1,-1));setContentView(frame);
        web.setBackgroundColor(Color.rgb(245,246,241));
        web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);
        web.getSettings().setAllowFileAccessFromFileURLs(false);web.getSettings().setAllowUniversalAccessFromFileURLs(false);
        web.addJavascriptInterface(new Bridge(),"Native");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,String url){return true;}
            @Override public boolean shouldOverrideUrlLoading(WebView v,android.webkit.WebResourceRequest r){return true;}
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView v,android.webkit.WebResourceRequest r){if(!r.getUrl().toString().startsWith("file:///android_asset/"))return new android.webkit.WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));return null;}
            @Override public void onPageFinished(WebView v,String url){ready=true;deliverImport();}
        });
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,()->back());
        web.loadUrl("file:///android_asset/index.html");
    }
    private void back(){if(web!=null)web.evaluateJavascript("window.appBack && window.appBack()",null);}
    @Override public void onBackPressed(){back();}
    @Override protected void onPause(){if(web!=null)web.evaluateJavascript("window.persistDraft && window.persistDraft()",null);super.onPause();}
    @Override protected void onSaveInstanceState(Bundle state){super.onSaveInstanceState(state);state.putString("export",pendingExport);state.putString("skinKey",pendingSkinKey);}
    @Override protected void onDestroy(){destroyed=true;if(web!=null){web.removeJavascriptInterface("Native");web.destroy();web=null;}super.onDestroy();}
    private String readStream(InputStream stream) throws IOException {
        try(InputStream in=stream;ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buffer=new byte[8192];int n;
            while((n=in.read(buffer))!=-1){if(out.size()+n>FILE_LIMIT)throw new IOException("文件超过 8 MB");out.write(buffer,0,n);}
            return new String(out.toByteArray(),StandardCharsets.UTF_8);
        }
    }
    private boolean validSkinKey(String key){return key!=null&&key.matches("(?:night-|paper-|ink-|moss-|cloud-|night-window-|tea-garden-)?(?:shared|emotion-[a-z0-9-]{1,64})");}
    private File skinFile(String key){return new File(new File(getFilesDir(),"skin-backgrounds"),key+".webp");}
    private boolean saveSkinBytes(String key,byte[] input){
        if(!validSkinKey(key)||input==null||input.length==0||input.length>FILE_LIMIT)return false;
        BitmapFactory.Options bounds=new BitmapFactory.Options();bounds.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(input,0,input.length,bounds);
        if(bounds.outWidth<1||bounds.outHeight<1||bounds.outWidth>30000||bounds.outHeight>30000||(long)bounds.outWidth*bounds.outHeight>80000000L)return false;
        BitmapFactory.Options options=new BitmapFactory.Options();options.inSampleSize=Math.max(1,(int)Math.ceil(Math.max(bounds.outWidth/1600d,bounds.outHeight/2200d)));
        Bitmap decoded=BitmapFactory.decodeByteArray(input,0,input.length,options);if(decoded==null)return false;
        try{
            int maxW=1600,maxH=2200;float scale=Math.min(1f,Math.min(maxW/(float)decoded.getWidth(),maxH/(float)decoded.getHeight()));
            Bitmap bitmap=scale<1f?Bitmap.createScaledBitmap(decoded,Math.max(1,Math.round(decoded.getWidth()*scale)),Math.max(1,Math.round(decoded.getHeight()*scale)),true):decoded;
            ByteArrayOutputStream bytes=new ByteArrayOutputStream();boolean encoded=bitmap.compress(Bitmap.CompressFormat.WEBP,84,bytes);if(bitmap!=decoded)bitmap.recycle();if(!encoded||bytes.size()>FILE_LIMIT)return false;
            File dir=new File(getFilesDir(),"skin-backgrounds");if(!dir.exists()&&!dir.mkdirs())return false;
            AtomicFile file=new AtomicFile(skinFile(key));FileOutputStream out=null;
            try{out=file.startWrite();out.write(bytes.toByteArray());file.finishWrite(out);return true;}catch(Exception e){if(out!=null)file.failWrite(out);return false;}
        }catch(Exception e){return false;}finally{decoded.recycle();}
    }
    private void deliverImport(){
        if(!ready||destroyed||(pendingImport==null&&pendingError==null))return;
        String script="window.onImportResult("+JSONObject.quote(pendingImport==null?"":pendingImport)+","+(pendingError==null?"null":JSONObject.quote(pendingError))+")";
        pendingImport=null;pendingError=null;web.evaluateJavascript(script,null);
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(result!=RESULT_OK||data==null||data.getData()==null){if(request==EXPORT)pendingExport=null;if(request==SKIN_IMPORT)pendingSkinKey=null;return;}
        final android.net.Uri uri=data.getData();final String value=pendingExport;
        if(request==EXPORT)pendingExport=null;
        final String skinKey=request==SKIN_IMPORT?pendingSkinKey:null;
        if(request==SKIN_IMPORT)pendingSkinKey=null;
        new Thread(()->{
            String imported=null,error=null;
            boolean skinSaved=false;
            try{
                if(request==IMPORT)imported=readStream(getContentResolver().openInputStream(uri));
                else if(request==SKIN_IMPORT){byte[] bytes;try(InputStream in=getContentResolver().openInputStream(uri);ByteArrayOutputStream out=new ByteArrayOutputStream()){if(in==null)throw new IOException("no stream");byte[] buffer=new byte[8192];int n;while((n=in.read(buffer))!=-1){if(out.size()+n>FILE_LIMIT)throw new IOException("too large");out.write(buffer,0,n);}bytes=out.toByteArray();}skinSaved=saveSkinBytes(skinKey,bytes);if(!skinSaved)throw new IOException("unsupported image");}
                else if(request==EXPORT&&value!=null)try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){if(out==null)throw new IOException();out.write(value.getBytes(StandardCharsets.UTF_8));}
            }catch(Exception e){error=request==IMPORT?"没能读取备份，或文件超过 8 MB":request==SKIN_IMPORT?"图片无法读取，或超过 8 MB":"没有导出成功，请换一个保存位置";}
            final String contents=imported,problem=error;
            final boolean saved=skinSaved;
            runOnUiThread(()->{if(destroyed)return;if(request==IMPORT){pendingImport=contents;pendingError=problem;deliverImport();}else if(request==SKIN_IMPORT){if(web!=null)web.evaluateJavascript("window.onThemeImageSelected&&window.onThemeImageSelected("+JSONObject.quote(skinKey)+","+saved+","+(problem==null?"null":JSONObject.quote(problem))+")",null);}else android.widget.Toast.makeText(this,problem==null?"备份已保存":problem,android.widget.Toast.LENGTH_LONG).show();});
        },"shenxing-file").start();
    }
    public class Bridge {
        @JavascriptInterface public String read(){return getSharedPreferences("shenxing",MODE_PRIVATE).getString("data","{}");}
        @JavascriptInterface public boolean write(String value){try{if(value==null||value.length()>LIMIT)return false;new JSONObject(value);return getSharedPreferences("shenxing",MODE_PRIVATE).edit().putString("data",value).commit();}catch(Exception e){return false;}}
        @JavascriptInterface public void close(){runOnUiThread(()->finish());}
        @JavascriptInterface public void copy(String value){runOnUiThread(()->((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("三思而后行话术",value)));}
        @JavascriptInterface public void exportData(String value){runOnUiThread(()->{pendingExport=value;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("application/json");i.putExtra(Intent.EXTRA_TITLE,"三思而后行备份-"+new java.text.SimpleDateFormat("yyyyMMdd-HHmm",java.util.Locale.ROOT).format(new java.util.Date())+".json");try{startActivityForResult(i,EXPORT);}catch(Exception e){pendingExport=null;android.widget.Toast.makeText(MainActivity.this,"没有可用的文件保存程序",1).show();}});}
        @JavascriptInterface public void importData(){runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("*/*");i.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/json","text/plain","application/octet-stream"});try{startActivityForResult(i,IMPORT);}catch(Exception e){pendingError="没有可用的文件选择程序";deliverImport();}});}
        @JavascriptInterface public void pickThemeImage(String key){runOnUiThread(()->{if(!validSkinKey(key)){if(web!=null)web.evaluateJavascript("window.onThemeImageSelected&&window.onThemeImageSelected('',false,'无效的图片位置')",null);return;}pendingSkinKey=key;Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("image/*");try{startActivityForResult(i,SKIN_IMPORT);}catch(Exception e){pendingSkinKey=null;if(web!=null)web.evaluateJavascript("window.onThemeImageSelected&&window.onThemeImageSelected("+JSONObject.quote(key)+",false,'没有可用的文件选择程序')",null);}});}
        @JavascriptInterface public boolean saveThemeBackground(String key,String dataUrl){try{if(dataUrl==null||dataUrl.length()>11000000)return false;int comma=dataUrl.indexOf(',');if(comma<0)return false;return saveSkinBytes(key,Base64.decode(dataUrl.substring(comma+1),Base64.DEFAULT));}catch(Exception e){return false;}}
        @JavascriptInterface public String readThemeImage(String key){if(!validSkinKey(key))return "";try(InputStream in=new AtomicFile(skinFile(key)).openRead();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] buffer=new byte[8192];int n;while((n=in.read(buffer))!=-1){if(out.size()+n>FILE_LIMIT)return "";out.write(buffer,0,n);}return "data:image/webp;base64,"+Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP);}catch(Exception e){return "";}}
        @JavascriptInterface public boolean deleteThemeImage(String key){if(!validSkinKey(key))return false;File f=skinFile(key);return !f.exists()||f.delete();}
        @JavascriptInterface public boolean saveRecovery(String value){
            if(value==null||value.getBytes(StandardCharsets.UTF_8).length>FILE_LIMIT)return false;
            AtomicFile file=new AtomicFile(new File(getFilesDir(),"before-import.json"));FileOutputStream out=null;
            try{out=file.startWrite();out.write(value.getBytes(StandardCharsets.UTF_8));file.finishWrite(out);return true;}catch(Exception e){if(out!=null)file.failWrite(out);return false;}
        }
        @JavascriptInterface public String readRecovery(){try{return readStream(new AtomicFile(new File(getFilesDir(),"before-import.json")).openRead());}catch(Exception e){return "";}}
    }
}

