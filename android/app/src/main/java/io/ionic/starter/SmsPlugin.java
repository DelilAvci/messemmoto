package io.ionic.starter;

import android.Manifest;
import android.telephony.SmsManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "Sms",
    permissions = {
        @Permission(strings = { Manifest.permission.SEND_SMS }, alias = "sms")
    }
)
public class SmsPlugin extends Plugin {

    @PluginMethod
    public void send(PluginCall call) {
        if (getPermissionState("sms") != PermissionState.GRANTED) {
            requestPermissionForAlias("sms", call, "smsPermissionCallback");
            return;
        }

        sendSms(call);
    }

    @PermissionCallback
    private void smsPermissionCallback(PluginCall call) {
        if (getPermissionState("sms") != PermissionState.GRANTED) {
            call.reject("SMS izni verilmedi");
            return;
        }

        sendSms(call);
    }

    private void sendSms(PluginCall call) {
        JSArray numbers = call.getArray("numbers");
        String text = call.getString("text");

        if (numbers == null || numbers.length() == 0) {
            call.reject("Telefon numarası gerekli");
            return;
        }

        if (text == null || text.isEmpty()) {
            call.reject("Mesaj metni gerekli");
            return;
        }

        try {
            SmsManager smsManager = SmsManager.getDefault();
            
            for (int i = 0; i < numbers.length(); i++) {
                String phoneNumber = numbers.getString(i);
                
                // Uzun mesajları parçalara böl
                if (text.length() > 160) {
                    java.util.ArrayList<String> parts = smsManager.divideMessage(text);
                    smsManager.sendMultipartTextMessage(phoneNumber, null, parts, null, null);
                } else {
                    smsManager.sendTextMessage(phoneNumber, null, text, null, null);
                }
            }

            JSObject ret = new JSObject();
            ret.put("sent", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("SMS gönderilemedi: " + e.getMessage(), e);
        }
    }
}
