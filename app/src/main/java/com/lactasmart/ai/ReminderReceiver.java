package com.lactasmart.ai;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class ReminderReceiver extends BroadcastReceiver {
    static final String CHANNEL_ID = "lactasmart_reminders";

    @Override
    public void onReceive(Context context, Intent intent) {
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Pengingat menyusui",
                    NotificationManager.IMPORTANCE_DEFAULT
            );
            channel.setDescription("Pengingat lembut untuk jadwal menyusui dan pumping.");
            manager.createNotificationChannel(channel);
        }

        android.app.Notification notification = new android.app.Notification.Builder(context, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle("LactaSmart AI")
                .setContentText("Saatnya sesi menyusui atau pumping berikutnya.")
                .setAutoCancel(true)
                .build();

        manager.notify(1024, notification);
    }
}
