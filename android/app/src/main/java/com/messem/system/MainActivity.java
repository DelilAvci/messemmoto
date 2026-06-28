package com.messem.system;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;
import io.ionic.starter.SmsPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SmsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
