package com.lactasmart.ai;

import android.Manifest;
import android.app.AlarmManager;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.app.TimePickerDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

public class MainActivity extends android.app.Activity {
    private static final int GOOGLE_SIGN_IN_REQUEST = 2408;
    private static final int PRIMARY = Color.rgb(0, 106, 99);
    private static final int PRIMARY_CONTAINER = Color.rgb(77, 182, 172);
    private static final int SECONDARY = Color.rgb(171, 44, 93);
    private static final int SECONDARY_CONTAINER = Color.rgb(255, 217, 225);
    private static final int SURFACE = Color.rgb(243, 250, 255);
    private static final int SURFACE_LOW = Color.rgb(230, 246, 255);
    private static final int SURFACE_HIGH = Color.rgb(213, 236, 248);
    private static final int ON_SURFACE = Color.rgb(7, 30, 39);
    private static final int ON_VARIANT = Color.rgb(61, 73, 71);
    private static final int OUTLINE = Color.rgb(109, 122, 119);

    private SharedPreferences prefs;
    private LinearLayout screen;
    private String activeTab = "Beranda";
    private String pendingGoogleApiBaseUrl = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("lactasmart", MODE_PRIVATE);
        requestNotificationPermission();
        if (prefs.getBoolean("loggedIn", false) && !prefs.getString("authToken", "").isEmpty()) {
            loadCurrentAccount();
            showApp("Beranda");
        } else {
            showLogin();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != GOOGLE_SIGN_IN_REQUEST) return;
        Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(data);
        try {
            GoogleSignInAccount account = task.getResult(ApiException.class);
            String idToken = account == null ? "" : account.getIdToken();
            if (idToken == null || idToken.isEmpty()) {
                Toast.makeText(this, "Token Google tidak diterima. Periksa konfigurasi Client ID.", Toast.LENGTH_LONG).show();
                return;
            }
            sendGoogleToken(idToken, null);
        } catch (ApiException error) {
            Toast.makeText(this, "Login Google dibatalkan atau gagal.", Toast.LENGTH_LONG).show();
        }
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 20);
        }
    }

    private void startGoogleSignIn() {
        String clientId = BuildConfig.GOOGLE_WEB_CLIENT_ID.trim();
        if (clientId.isEmpty()) {
            Toast.makeText(this, "Login Google belum aktif. Isi googleWebClientId di local.properties lalu build APK lagi.", Toast.LENGTH_LONG).show();
            return;
        }

        pendingGoogleApiBaseUrl = apiBaseUrl();
        GoogleSignInOptions options = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                .requestEmail()
                .requestIdToken(clientId)
                .build();
        GoogleSignInClient client = GoogleSignIn.getClient(this, options);
        startActivityForResult(client.getSignInIntent(), GOOGLE_SIGN_IN_REQUEST);
    }

    private void sendGoogleToken(String idToken, JSONObject profileData) {
        JSONObject body = profileData == null ? new JSONObject() : profileData;
        try {
            body.put("idToken", idToken);
        } catch (JSONException ignored) { }

        ApiClient.post(pendingGoogleApiBaseUrl.isEmpty() ? apiBaseUrl() : pendingGoogleApiBaseUrl, "/auth/google", body, null, new ApiClient.Callback() {
            @Override public void onSuccess(JSONObject response) {
                saveRemoteSession(response);
                Toast.makeText(MainActivity.this, "Berhasil masuk dengan Google.", Toast.LENGTH_SHORT).show();
                showApp("Beranda");
            }

            @Override public void onHttpError(int status, JSONObject response, String message) {
                if (status == 428 && response.optBoolean("needsProfileSetup", false)) {
                    showGoogleProfileSetup(idToken, response.optString("motherName", ""));
                } else {
                    Toast.makeText(MainActivity.this, message, Toast.LENGTH_LONG).show();
                }
            }

            @Override public void onError(String message) {
                Toast.makeText(MainActivity.this, message, Toast.LENGTH_LONG).show();
            }
        });
    }

    private void showGoogleProfileSetup(String idToken, String suggestedMotherName) {
        ScrollView scroll = new ScrollView(this);
        LinearLayout root = baseRoot();
        root.setPadding(dp(24), dp(34), dp(24), dp(34));
        scroll.addView(root);

        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.addView(heroIllustration(), new LinearLayout.LayoutParams(dp(180), dp(132)));
        root.addView(text("Lengkapi Akun Google", 26, PRIMARY, true));
        root.addView(text("Data ini dipakai untuk membuat target menyusui dan saran harian yang lebih sesuai.", 15, ON_VARIANT, false));

        EditText motherName = input("Nama ibu");
        motherName.setText(clean(suggestedMotherName, ""));
        root.addView(motherName, matchWrapMargins(0, dp(24), 0, dp(10)));

        EditText babyName = input("Nama bayi");
        root.addView(babyName, matchWrapMargins(0, 0, 0, dp(10)));

        EditText babyMonths = input("Usia bayi dalam bulan");
        babyMonths.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
        root.addView(babyMonths, matchWrapMargins(0, 0, 0, dp(10)));

        EditText targetSessions = input("Target sesi per hari, contoh 8");
        targetSessions.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
        targetSessions.setText("8");
        root.addView(targetSessions, matchWrapMargins(0, 0, 0, dp(10)));

        Spinner workStatus = new Spinner(this);
        workStatus.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, new String[]{"Sudah kembali bekerja", "Masih cuti melahirkan", "Bekerja dari rumah", "Belum bekerja"}));
        workStatus.setBackground(rounded(SURFACE_LOW, dp(10), 0));
        root.addView(workStatus, new LinearLayout.LayoutParams(-1, dp(54)));

        Button save = button("Simpan dan Masuk", PRIMARY, Color.WHITE);
        save.setOnClickListener(v -> {
            String mother = clean(motherName.getText().toString(), "");
            String baby = clean(babyName.getText().toString(), "");
            int age = parsePositiveInt(babyMonths.getText().toString(), 0);
            int target = parsePositiveInt(targetSessions.getText().toString(), 8);
            if (mother.isEmpty() || baby.isEmpty()) {
                Toast.makeText(this, "Nama ibu dan nama bayi wajib diisi.", Toast.LENGTH_LONG).show();
                return;
            }
            JSONObject body = new JSONObject();
            try {
                body.put("motherName", mother);
                body.put("babyName", baby);
                body.put("babyMonths", age);
                body.put("targetSessions", target);
                body.put("workStatus", workStatus.getSelectedItem().toString());
            } catch (JSONException ignored) { }
            save.setEnabled(false);
            save.setText("Menyimpan...");
            sendGoogleToken(idToken, body);
        });
        root.addView(save, matchWrapMargins(0, dp(22), 0, dp(10)));

        Button back = button("Kembali", SECONDARY_CONTAINER, ON_SURFACE);
        back.setOnClickListener(v -> showLogin());
        root.addView(back);

        setContentView(scroll);
    }

    private void showLogin() {
        LinearLayout root = baseRoot();
        root.setGravity(Gravity.CENTER);
        root.setPadding(dp(24), dp(42), dp(24), dp(32));

        TextView logo = text("LactaSmart AI", 30, PRIMARY, true);
        logo.setGravity(Gravity.CENTER);
        root.addView(heroIllustration(), new LinearLayout.LayoutParams(dp(210), dp(150)));
        root.addView(logo);

        TextView mark = text("Pendamping menyusui untuk ibu bekerja", 20, ON_SURFACE, true);
        mark.setGravity(Gravity.CENTER);
        mark.setPadding(0, dp(18), 0, dp(8));
        root.addView(mark);

        TextView copy = text("Catat sesi menyusui atau pumping, pantau kendala, pasang pengingat, dan dapatkan saran praktis dalam satu aplikasi yang mudah dipakai.", 16, ON_VARIANT, false);
        copy.setGravity(Gravity.CENTER);
        root.addView(copy);

        EditText email = input("Email");
        email.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
        root.addView(email, matchWrapMargins(0, dp(24), 0, dp(10)));

        EditText password = input("Password");
        password.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);
        root.addView(password, matchWrapMargins(0, 0, 0, dp(16)));

        Button login = button("Masuk", PRIMARY, Color.WHITE);
        login.setOnClickListener(v -> {
            String normalizedEmail = normalizeEmail(email.getText().toString());
            String enteredPassword = password.getText().toString();
            if (!isValidEmail(normalizedEmail) || enteredPassword.length() < 6) {
                Toast.makeText(this, "Masukkan email dan password minimal 6 karakter.", Toast.LENGTH_LONG).show();
                return;
            }
            String apiBaseUrl = apiBaseUrl();
            login.setEnabled(false);
            login.setText("Menghubungkan...");
            JSONObject body = new JSONObject();
            try {
                body.put("email", normalizedEmail);
                body.put("password", enteredPassword);
            } catch (JSONException ignored) { }
            ApiClient.post(apiBaseUrl, "/auth/login", body, null, new ApiClient.Callback() {
                @Override public void onSuccess(JSONObject response) {
                    saveRemoteSession(response);
                    showApp("Beranda");
                }

                @Override public void onError(String message) {
                    login.setEnabled(true);
                    login.setText("Masuk");
                    Toast.makeText(MainActivity.this, message, Toast.LENGTH_LONG).show();
                }
            });
        });
        root.addView(login, matchWrapMargins(0, dp(8), 0, dp(10)));

        Button google = button("Masuk dengan Google", Color.WHITE, ON_SURFACE);
        google.setBackground(rounded(Color.WHITE, dp(12), OUTLINE));
        google.setOnClickListener(v -> startGoogleSignIn());
        root.addView(google, matchWrapMargins(0, 0, 0, dp(10)));

        Button register = button("Buat Akun Baru", SECONDARY_CONTAINER, ON_SURFACE);
        register.setOnClickListener(v -> showRegister());
        root.addView(register, matchWrapMargins(0, 0, 0, dp(10)));

        TextView rule = text("Pengguna baru perlu membuat akun terlebih dahulu. Akun dan catatan akan disimpan di server PostgreSQL.", 13, ON_VARIANT, false);
        rule.setGravity(Gravity.CENTER);
        root.addView(rule);

        setContentView(root);
    }

    private void showRegister() {
        ScrollView scroll = new ScrollView(this);
        LinearLayout root = baseRoot();
        root.setPadding(dp(24), dp(34), dp(24), dp(34));
        scroll.addView(root);

        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.addView(heroIllustration(), new LinearLayout.LayoutParams(dp(190), dp(140)));
        root.addView(text("Buat Akun Baru", 28, PRIMARY, true));
        root.addView(text("Isi data dasar agar LactaSmart AI bisa menyiapkan target dan saran yang sesuai.", 15, ON_VARIANT, false));

        EditText motherName = input("Nama ibu");
        root.addView(motherName, matchWrapMargins(0, dp(24), 0, dp(10)));

        EditText email = input("Email");
        email.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
        root.addView(email, matchWrapMargins(0, 0, 0, dp(10)));

        EditText password = input("Password minimal 6 karakter");
        password.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);
        root.addView(password, matchWrapMargins(0, 0, 0, dp(10)));

        EditText confirmPassword = input("Ulangi password");
        confirmPassword.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);
        root.addView(confirmPassword, matchWrapMargins(0, 0, 0, dp(10)));

        EditText babyName = input("Nama bayi");
        root.addView(babyName, matchWrapMargins(0, dp(8), 0, dp(10)));

        EditText babyMonths = input("Usia bayi dalam bulan");
        babyMonths.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
        root.addView(babyMonths, matchWrapMargins(0, 0, 0, dp(10)));

        EditText targetSessions = input("Target sesi per hari, contoh 8");
        targetSessions.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
        root.addView(targetSessions, matchWrapMargins(0, 0, 0, dp(10)));

        Spinner workStatus = new Spinner(this);
        workStatus.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, new String[]{"Sudah kembali bekerja", "Masih cuti melahirkan", "Bekerja dari rumah", "Belum bekerja"}));
        workStatus.setBackground(rounded(SURFACE_LOW, dp(10), 0));
        root.addView(workStatus, new LinearLayout.LayoutParams(-1, dp(54)));

        Button create = button("Daftar dan Masuk", PRIMARY, Color.WHITE);
        create.setOnClickListener(v -> {
            String normalizedEmail = normalizeEmail(email.getText().toString());
            String passwordText = password.getText().toString();
            String confirmText = confirmPassword.getText().toString();
            String mother = clean(motherName.getText().toString(), "");
            String baby = clean(babyName.getText().toString(), "");
            int age = parsePositiveInt(babyMonths.getText().toString(), 0);
            int target = parsePositiveInt(targetSessions.getText().toString(), 8);
            String apiBaseUrl = apiBaseUrl();

            if (mother.isEmpty() || baby.isEmpty()) {
                Toast.makeText(this, "Nama ibu dan nama bayi wajib diisi.", Toast.LENGTH_LONG).show();
                return;
            }
            if (!isValidEmail(normalizedEmail)) {
                Toast.makeText(this, "Gunakan format email yang benar.", Toast.LENGTH_LONG).show();
                return;
            }
            if (passwordText.length() < 6 || !passwordText.equals(confirmText)) {
                Toast.makeText(this, "Password minimal 6 karakter dan harus sama.", Toast.LENGTH_LONG).show();
                return;
            }
            if (age < 0 || target < 1) {
                Toast.makeText(this, "Usia bayi dan target harian perlu diisi dengan angka yang benar.", Toast.LENGTH_LONG).show();
                return;
            }

            JSONObject body = new JSONObject();
            try {
                body.put("email", normalizedEmail);
                body.put("password", passwordText);
                body.put("motherName", mother);
                body.put("babyName", baby);
                body.put("babyMonths", age);
                body.put("targetSessions", target);
                body.put("workStatus", workStatus.getSelectedItem().toString());
            } catch (JSONException ignored) { }

            create.setEnabled(false);
            create.setText("Membuat akun...");
            ApiClient.post(apiBaseUrl, "/auth/register", body, null, new ApiClient.Callback() {
                @Override public void onSuccess(JSONObject response) {
                    saveRemoteSession(response);
                    Toast.makeText(MainActivity.this, "Akun berhasil dibuat di PostgreSQL.", Toast.LENGTH_SHORT).show();
                    showApp("Beranda");
                }

                @Override public void onError(String message) {
                    create.setEnabled(true);
                    create.setText("Daftar dan Masuk");
                    Toast.makeText(MainActivity.this, message, Toast.LENGTH_LONG).show();
                }
            });
        });
        root.addView(create, matchWrapMargins(0, dp(22), 0, dp(10)));

        Button google = button("Daftar dengan Google", Color.WHITE, ON_SURFACE);
        google.setBackground(rounded(Color.WHITE, dp(12), OUTLINE));
        google.setOnClickListener(v -> startGoogleSignIn());
        root.addView(google, matchWrapMargins(0, 0, 0, dp(10)));

        Button back = button("Sudah Punya Akun", SECONDARY_CONTAINER, ON_SURFACE);
        back.setOnClickListener(v -> showLogin());
        root.addView(back);

        setContentView(scroll);
    }

    private void showApp(String tab) {
        activeTab = tab;
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(SURFACE);

        root.addView(header(), new LinearLayout.LayoutParams(-1, dp(72)));

        FrameLayout contentFrame = new FrameLayout(this);
        ScrollView scroll = new ScrollView(this);
        screen = new LinearLayout(this);
        screen.setOrientation(LinearLayout.VERTICAL);
        screen.setPadding(dp(20), dp(10), dp(20), dp(24));
        scroll.addView(screen);
        contentFrame.addView(scroll);
        root.addView(contentFrame, new LinearLayout.LayoutParams(-1, 0, 1));

        root.addView(bottomNav(), new LinearLayout.LayoutParams(-1, dp(76)));
        setContentView(root);

        if ("Beranda".equals(tab)) renderHome();
        if ("Jadwal".equals(tab)) renderSchedule();
        if ("Catatan".equals(tab)) renderLogs();
        if ("Edukasi".equals(tab)) renderEducation();
        if ("Profil".equals(tab)) renderProfile();
    }

    private View header() {
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(20), dp(8), dp(20), dp(4));
        header.setBackgroundColor(SURFACE);

        TextView avatar = text("LS", 14, Color.WHITE, true);
        avatar.setGravity(Gravity.CENTER);
        avatar.setBackground(rounded(PRIMARY_CONTAINER, dp(28), 0));
        header.addView(avatar, new LinearLayout.LayoutParams(dp(44), dp(44)));

        LinearLayout titleWrap = new LinearLayout(this);
        titleWrap.setOrientation(LinearLayout.VERTICAL);
        titleWrap.setPadding(dp(12), 0, 0, 0);
        titleWrap.addView(text("LactaSmart AI", 20, PRIMARY, true));
        titleWrap.addView(text("Tenang, terarah, setiap sesi", 12, ON_VARIANT, false));
        header.addView(titleWrap, new LinearLayout.LayoutParams(0, -2, 1));

        Button bell = smallButton("Ingatkan");
        bell.setOnClickListener(v -> scheduleReminder());
        header.addView(bell);
        return header;
    }

    private LinearLayout bottomNav() {
        LinearLayout nav = new LinearLayout(this);
        nav.setGravity(Gravity.CENTER);
        nav.setPadding(dp(8), dp(8), dp(8), dp(10));
        nav.setBackground(rounded(Color.WHITE, dp(22), 0));
        addNavButton(nav, "Beranda");
        addNavButton(nav, "Jadwal");
        addNavButton(nav, "Catatan");
        addNavButton(nav, "Edukasi");
        addNavButton(nav, "Profil");
        return nav;
    }

    private void addNavButton(LinearLayout nav, String label) {
        Button item = smallButton(label);
        boolean active = label.equals(activeTab);
        item.setTextColor(active ? PRIMARY : ON_VARIANT);
        item.setBackground(rounded(active ? SURFACE_LOW : Color.TRANSPARENT, dp(24), 0));
        item.setOnClickListener(v -> showApp(label));
        nav.addView(item, new LinearLayout.LayoutParams(0, dp(54), 1));
    }

    private void renderHome() {
        screen.removeAllViews();
        String mother = prefs.getString("motherName", "Sari");
        String baby = prefs.getString("babyName", "Leo");
        int babyMonths = prefs.getInt("babyMonths", 4);
        int logged = prefs.getInt("loggedSessions", 0);
        int target = prefs.getInt("targetSessions", 8);

        screen.addView(text("Selamat pagi, " + mother + "!", 24, ON_SURFACE, true));
        screen.addView(text("Bayi " + baby + " berusia " + babyMonths + " bulan.", 15, ON_VARIANT, false));

        LinearLayout progress = card();
        progress.setGravity(Gravity.CENTER);
        TextView ratio = text(logged + "/" + target, 36, PRIMARY, true);
        ratio.setGravity(Gravity.CENTER);
        progress.addView(ratio);
        ProgressBar bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(target);
        bar.setProgress(logged);
        progress.addView(bar, matchWrapMargins(0, dp(10), 0, dp(10)));
        progress.addView(text("Target Hari Ini", 20, ON_SURFACE, true));
        progress.addView(text(progressLabel(logged, target), 14, ON_VARIANT, false));
        screen.addView(progress, matchWrapMargins(0, dp(22), 0, dp(14)));

        LinearLayout next = card();
        next.setBackground(rounded(PRIMARY, dp(18), 0));
        next.addView(text("SESI BERIKUTNYA", 12, Color.WHITE, true));
        next.addView(text("10:30 - Pumping di tempat kerja", 22, Color.WHITE, true));
        next.addView(text("Ketuk tombol ini untuk memasang pengingat.", 14, Color.WHITE, false));
        Button reminder = button("Pasang Pengingat", Color.WHITE, PRIMARY);
        reminder.setOnClickListener(v -> scheduleReminder());
        next.addView(reminder, matchWrapMargins(0, dp(16), 0, 0));
        screen.addView(next, matchWrapMargins(0, 0, 0, dp(14)));

        LinearLayout insight = card();
        insight.setBackground(rounded(SURFACE_LOW, dp(18), PRIMARY));
        insight.addView(text("Saran untuk Ibu", 20, PRIMARY, true));
        insight.addView(text(recommendation(), 15, ON_VARIANT, false));
        screen.addView(insight, matchWrapMargins(0, 0, 0, dp(20)));

        screen.addView(text("Catat Cepat", 20, ON_SURFACE, true));
        LinearLayout actions = new LinearLayout(this);
        actions.setOrientation(LinearLayout.HORIZONTAL);
        Button nursing = button("Menyusui", SECONDARY_CONTAINER, ON_SURFACE);
        nursing.setOnClickListener(v -> showApp("Catatan"));
        Button pumping = button("Pumping", SURFACE_HIGH, ON_SURFACE);
        pumping.setOnClickListener(v -> showApp("Catatan"));
        actions.addView(nursing, new LinearLayout.LayoutParams(0, dp(56), 1));
        actions.addView(pumping, new LinearLayout.LayoutParams(0, dp(56), 1));
        screen.addView(actions, matchWrapMargins(0, dp(10), 0, 0));
    }

    private void renderSchedule() {
        screen.removeAllViews();
        screen.addView(text("Jadwal", 24, PRIMARY, true));
        screen.addView(text("Contoh jadwal harian yang mudah diikuti saat bekerja.", 15, ON_VARIANT, false));

        String[] items = {
                "06:30 - Menyusui sebelum berangkat kerja",
                "10:30 - Pumping di tempat kerja",
                "13:30 - Pumping setelah makan siang",
                "16:30 - Pumping sebelum pulang",
                "20:00 - Menyusui dan waktu tenang"
        };
        for (String item : items) {
            LinearLayout row = card();
            row.addView(text(item, 17, ON_SURFACE, true));
            row.addView(text("Pengingat siap dipasang", 13, PRIMARY, false));
            screen.addView(row, matchWrapMargins(0, dp(14), 0, 0));
        }
    }

    private void renderLogs() {
        screen.removeAllViews();
        screen.addView(text("Catatan Aktivitas", 24, PRIMARY, true));
        screen.addView(text("Catat menyusui, pumping, atau sesi yang terlewat dengan cepat.", 15, ON_VARIANT, false));

        RadioGroup type = new RadioGroup(this);
        type.setOrientation(RadioGroup.HORIZONTAL);
        type.setPadding(0, dp(14), 0, dp(8));
        RadioButton nursing = radio("Menyusui", true);
        RadioButton pumping = radio("Pumping", false);
        RadioButton missed = radio("Terlewat", false);
        type.addView(nursing);
        type.addView(pumping);
        type.addView(missed);
        screen.addView(type);

        EditText duration = input("Durasi dalam menit");
        duration.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
        duration.setText("15");
        screen.addView(duration, matchWrapMargins(0, dp(6), 0, dp(10)));

        EditText volume = input("Jumlah ASI dalam ml, boleh dikosongkan");
        volume.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
        screen.addView(volume, matchWrapMargins(0, 0, 0, dp(10)));

        Spinner barrier = new Spinner(this);
        String[] barriers = {"Tidak Ada", "Lupa", "Tidak Ada Ruang", "Pekerjaan", "Kelelahan", "ASI Terasa Berkurang", "Nyeri"};
        barrier.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, barriers));
        barrier.setBackground(rounded(SURFACE_LOW, dp(10), 0));
        screen.addView(barrier, new LinearLayout.LayoutParams(-1, dp(54)));

        TextView confidenceLabel = text("Rasa percaya diri: 3 / 4", 16, ON_SURFACE, true);
        screen.addView(confidenceLabel, matchWrapMargins(0, dp(18), 0, 0));
        SeekBar confidence = new SeekBar(this);
        confidence.setMax(3);
        confidence.setProgress(prefs.getInt("confidence", 3) - 1);
        confidence.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar seekBar, int progress, boolean fromUser) {
                confidenceLabel.setText("Rasa percaya diri: " + (progress + 1) + " / 4");
            }
            @Override public void onStartTrackingTouch(SeekBar seekBar) { }
            @Override public void onStopTrackingTouch(SeekBar seekBar) { }
        });
        screen.addView(confidence);

        Button save = button("Simpan Catatan", PRIMARY, Color.WHITE);
        save.setOnClickListener(v -> {
            hideKeyboard(duration);
            String selectedType = selectedType(nursing, pumping, missed);
            String selectedBarrier = barrier.getSelectedItem().toString();
            int durationMinutes = parsePositiveInt(duration.getText().toString(), 15);
            String volumeText = clean(volume.getText().toString(), "");
            int confidenceValue = confidence.getProgress() + 1;
            String time = new SimpleDateFormat("HH:mm", Locale.getDefault()).format(new Date());
            String log = selectedType + ", " + durationMinutes + " menit, " + time;

            JSONObject body = new JSONObject();
            try {
                body.put("activityType", selectedType);
                body.put("durationMinutes", durationMinutes);
                body.put("volumeMl", volumeText);
                body.put("barrier", selectedBarrier);
                body.put("confidence", confidenceValue);
            } catch (JSONException ignored) { }

            save.setEnabled(false);
            save.setText("Menyimpan...");
            ApiClient.post(apiBaseUrl(), "/activities", body, authToken(), new ApiClient.Callback() {
                @Override public void onSuccess(JSONObject response) {
                    int logged = prefs.getInt("loggedSessions", 0);
                    int missedCount = prefs.getInt("missedSessions", 0);
                    if ("Terlewat".equals(selectedType)) missedCount += 1;
                    else logged += 1;
                    prefs.edit()
                            .putInt("loggedSessions", Math.min(logged, 12))
                            .putInt("missedSessions", missedCount)
                            .putString("lastBarrier", selectedBarrier)
                            .putInt("confidence", confidenceValue)
                            .putString("lastLog", log)
                            .apply();
                    Toast.makeText(MainActivity.this, "Catatan tersimpan di PostgreSQL.", Toast.LENGTH_SHORT).show();
                    showApp("Beranda");
                }

                @Override public void onError(String message) {
                    save.setEnabled(true);
                    save.setText("Simpan Catatan");
                    Toast.makeText(MainActivity.this, message, Toast.LENGTH_LONG).show();
                }
            });
        });
        screen.addView(save, matchWrapMargins(0, dp(24), 0, dp(10)));

        LinearLayout last = card();
        last.addView(text("Catatan Terakhir", 18, PRIMARY, true));
        last.addView(text(prefs.getString("lastLog", "Belum ada catatan"), 15, ON_VARIANT, false));
        screen.addView(last);
    }

    private void renderEducation() {
        screen.removeAllViews();
        screen.addView(text("Edukasi Menyusui", 24, PRIMARY, true));
        screen.addView(text("Bacaan singkat dan praktis sesuai kendala yang sering dialami ibu.", 15, ON_VARIANT, false));

        addArticle("Tetap Menyusui Saat Kembali Bekerja", "Buat jadwal pumping yang realistis dan siapkan perlengkapan kecil sebelum berangkat kerja.", "Pilihan");
        addArticle("Pumping di Ruang Terbatas", "Gunakan sudut yang bersih dan privat, bra hands-free, tas pendingin, dan waktu yang konsisten.", "Tempat Kerja");
        addArticle("Istirahat dan Produksi ASI", "Kurang istirahat bisa memengaruhi kelancaran ASI. Coba tambah minum dan jeda istirahat singkat.", "Percaya Diri");
        addArticle("Pertolongan Awal Saat Puting Nyeri", "Periksa pelekatan bayi atau ukuran corong pompa. Jika nyeri berlanjut, hubungi bidan atau konselor laktasi.", "Nyaman");
        addArticle("Hak Ibu Menyusui di Tempat Kerja", "Sampaikan kebutuhan dengan jelas dan diskusikan waktu pumping yang tetap dengan tempat kerja.", "Hak Ibu");
    }

    private void addArticle(String title, String body, String tag) {
        LinearLayout article = card();
        article.addView(chip(tag));
        article.addView(text(title, 18, ON_SURFACE, true));
        article.addView(text(body, 14, ON_VARIANT, false));
        screen.addView(article, matchWrapMargins(0, dp(14), 0, 0));
    }

    private void renderProfile() {
        screen.removeAllViews();
        screen.addView(text("Profil", 24, PRIMARY, true));
        screen.addView(text("Data ibu dan bayi untuk membuat saran lebih sesuai.", 15, ON_VARIANT, false));

        LinearLayout profile = card();
        profile.addView(text("Ibu: " + prefs.getString("motherName", "Sari"), 18, ON_SURFACE, true));
        profile.addView(text("Bayi: " + prefs.getString("babyName", "Leo") + ", " + prefs.getInt("babyMonths", 4) + " bulan", 16, ON_VARIANT, false));
        profile.addView(text("Email: " + prefs.getString("currentEmail", "-"), 16, ON_VARIANT, false));
        profile.addView(text("Status kerja: " + prefs.getString("workStatus", "Sudah kembali bekerja"), 16, ON_VARIANT, false));
        profile.addView(text("Target: " + prefs.getInt("targetSessions", 8) + " sesi per hari", 16, ON_VARIANT, false));
        screen.addView(profile, matchWrapMargins(0, dp(18), 0, dp(16)));

        LinearLayout efficacy = card();
        efficacy.addView(text("Rasa Percaya Diri", 18, PRIMARY, true));
        efficacy.addView(text(prefs.getInt("confidence", 3) + " / 4", 34, SECONDARY, true));
        efficacy.addView(text("Nilai ini membantu aplikasi memilih saran yang lebih sesuai: jadwal praktis atau dukungan semangat.", 14, ON_VARIANT, false));
        screen.addView(efficacy);

        Button reset = button("Reset Data Harian", SECONDARY_CONTAINER, ON_SURFACE);
        reset.setOnClickListener(v -> {
            reset.setEnabled(false);
            ApiClient.delete(apiBaseUrl(), "/activities/today", authToken(), new ApiClient.Callback() {
                @Override public void onSuccess(JSONObject response) {
                    prefs.edit()
                            .putInt("loggedSessions", 0)
                            .putInt("missedSessions", 0)
                            .putString("lastBarrier", "Tidak Ada")
                            .putString("lastLog", "Belum ada catatan")
                            .apply();
                    Toast.makeText(MainActivity.this, "Data harian di PostgreSQL sudah dihapus.", Toast.LENGTH_SHORT).show();
                    showApp("Beranda");
                }

                @Override public void onError(String message) {
                    reset.setEnabled(true);
                    Toast.makeText(MainActivity.this, message, Toast.LENGTH_LONG).show();
                }
            });
        });
        screen.addView(reset, matchWrapMargins(0, dp(20), 0, 0));

        Button logout = button("Keluar dari Akun", PRIMARY, Color.WHITE);
        logout.setOnClickListener(v -> {
            prefs.edit()
                    .putBoolean("loggedIn", false)
                    .remove("currentEmail")
                    .remove("authToken")
                    .apply();
            showLogin();
        });
        screen.addView(logout, matchWrapMargins(0, dp(10), 0, 0));
    }

    private String recommendation() {
        int logged = prefs.getInt("loggedSessions", 0);
        int target = prefs.getInt("targetSessions", 8);
        int confidence = prefs.getInt("confidence", 3);
        String barrier = prefs.getString("lastBarrier", "Tidak Ada Ruang");
        boolean lowCompliance = logged < Math.ceil(target * 0.7);

        if (lowCompliance && "Lupa".equals(barrier)) {
            return "Catatan hari ini masih di bawah target dan Ibu sempat lupa. Coba pasang satu pengingat tambahan dan kaitkan pumping dengan rutinitas harian.";
        }
        if (lowCompliance && "Tidak Ada Ruang".equals(barrier)) {
            return "Ibu mencatat kendala ruang. Coba siapkan perlengkapan pumping ringkas dan sepakati waktu atau ruang privat dengan tempat kerja.";
        }
        if (confidence <= 2) {
            return "Rasa percaya diri hari ini sedang rendah. Mulai dari satu sesi yang paling mudah dilakukan, lalu baca panduan singkat untuk menambah keyakinan.";
        }
        if ("ASI Terasa Berkurang".equals(barrier)) {
            return "Ibu mencatat ASI terasa berkurang. Utamakan jadwal yang teratur, cukup minum, dan istirahat. Lihat pola beberapa hari, bukan hanya satu sesi.";
        }
        if ("Nyeri".equals(barrier)) {
            return "Ada catatan nyeri. Periksa pelekatan bayi atau ukuran corong pompa. Jika berlanjut, sebaiknya konsultasi dengan bidan atau konselor laktasi.";
        }
        return "Ibu sudah berada di jalur yang baik. Aktifkan pengingat sesi berikutnya dan catat setiap sesi agar pola harian mudah dipantau.";
    }

    private String progressLabel(int logged, int target) {
        if (logged >= target) return "Target hari ini tercapai.";
        if (logged >= target / 2) return "Sudah setengah jalan menuju target.";
        return "Langkah kecil tetap berarti. Sesi berikutnya sudah dijadwalkan.";
    }

    private void scheduleReminder() {
        Calendar initial = Calendar.getInstance();
        initial.add(Calendar.HOUR_OF_DAY, 1);
        TimePickerDialog dialog = new TimePickerDialog(
                this,
                (view, hourOfDay, minute) -> {
                    Calendar reminderTime = nextReminderTime(hourOfDay, minute);
                    scheduleLocalReminder(reminderTime);
                    askAddToCalendar(reminderTime);
                },
                initial.get(Calendar.HOUR_OF_DAY),
                initial.get(Calendar.MINUTE),
                true
        );
        dialog.setTitle("Pilih jam pengingat");
        dialog.show();
    }

    private Calendar nextReminderTime(int hourOfDay, int minute) {
        Calendar selected = Calendar.getInstance();
        selected.set(Calendar.HOUR_OF_DAY, hourOfDay);
        selected.set(Calendar.MINUTE, minute);
        selected.set(Calendar.SECOND, 0);
        selected.set(Calendar.MILLISECOND, 0);
        if (selected.getTimeInMillis() <= System.currentTimeMillis()) {
            selected.add(Calendar.DAY_OF_MONTH, 1);
        }
        return selected;
    }

    private void scheduleLocalReminder(Calendar reminderTime) {
        Intent intent = new Intent(this, ReminderReceiver.class);
        PendingIntent pending = PendingIntent.getBroadcast(
                this,
                (int) (reminderTime.getTimeInMillis() % Integer.MAX_VALUE),
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        AlarmManager alarm = (AlarmManager) getSystemService(ALARM_SERVICE);
        long triggerAt = reminderTime.getTimeInMillis();
        try {
            if (Build.VERSION.SDK_INT >= 31 && !alarm.canScheduleExactAlarms()) {
                startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM));
                Toast.makeText(this, "Izinkan alarm tepat waktu, lalu ketuk pengingat lagi.", Toast.LENGTH_LONG).show();
                return;
            }
            alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pending);
            Toast.makeText(this, "Notifikasi aplikasi dipasang pukul " + formatTime(reminderTime) + ".", Toast.LENGTH_LONG).show();
        } catch (SecurityException ex) {
            alarm.set(AlarmManager.RTC_WAKEUP, triggerAt, pending);
            Toast.makeText(this, "Notifikasi aplikasi dipasang pukul " + formatTime(reminderTime) + " dengan izin alarm standar.", Toast.LENGTH_LONG).show();
        }
    }

    private void askAddToCalendar(Calendar reminderTime) {
        new AlertDialog.Builder(this)
                .setTitle("Tambahkan ke Google Calendar?")
                .setMessage("Aplikasi akan membuka kalender pengguna dengan jadwal ini. Simpan event di Google Calendar agar pengingat kalender dan email mengikuti pengaturan akun Google pengguna.")
                .setPositiveButton("Buka Kalender", (dialog, which) -> openCalendarEvent(reminderTime))
                .setNegativeButton("Nanti", null)
                .show();
    }

    private void openCalendarEvent(Calendar reminderTime) {
        Calendar endTime = (Calendar) reminderTime.clone();
        endTime.add(Calendar.MINUTE, 30);
        String title = "LactaSmart AI - Sesi menyusui/pumping";
        String description = "Pengingat sesi menyusui atau pumping. Aktifkan notifikasi dan email reminder di Google Calendar bila tersedia.";
        Intent calendarIntent = new Intent(Intent.ACTION_INSERT)
                .setData(CalendarContract.Events.CONTENT_URI)
                .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, reminderTime.getTimeInMillis())
                .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, endTime.getTimeInMillis())
                .putExtra(CalendarContract.Events.TITLE, title)
                .putExtra(CalendarContract.Events.DESCRIPTION, description)
                .putExtra(CalendarContract.Events.EVENT_LOCATION, "Sesuai lokasi Ibu")
                .putExtra(CalendarContract.Events.AVAILABILITY, CalendarContract.Events.AVAILABILITY_BUSY);
        if (calendarIntent.resolveActivity(getPackageManager()) != null) {
            startActivity(calendarIntent);
        } else {
            openGoogleCalendarWeb(reminderTime, endTime, title, description);
        }
    }

    private void openGoogleCalendarWeb(Calendar startTime, Calendar endTime, String title, String description) {
        Uri calendarUri = Uri.parse("https://calendar.google.com/calendar/render").buildUpon()
                .appendQueryParameter("action", "TEMPLATE")
                .appendQueryParameter("text", title)
                .appendQueryParameter("dates", formatCalendarUtc(startTime) + "/" + formatCalendarUtc(endTime))
                .appendQueryParameter("details", description)
                .appendQueryParameter("location", "Sesuai lokasi Ibu")
                .build();
        Intent webIntent = new Intent(Intent.ACTION_VIEW, calendarUri);
        if (webIntent.resolveActivity(getPackageManager()) != null) {
            startActivity(webIntent);
        } else {
            Toast.makeText(this, "Google Calendar atau browser tidak ditemukan di perangkat ini.", Toast.LENGTH_LONG).show();
        }
    }

    private String formatCalendarUtc(Calendar calendar) {
        SimpleDateFormat formatter = new SimpleDateFormat("yyyyMMdd'T'HHmmss'Z'", Locale.US);
        formatter.setTimeZone(TimeZone.getTimeZone("UTC"));
        return formatter.format(calendar.getTime());
    }

    private String formatTime(Calendar calendar) {
        return new SimpleDateFormat("HH:mm", Locale.getDefault()).format(calendar.getTime());
    }

    private LinearLayout baseRoot() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(SURFACE);
        return root;
    }

    private LinearLayout card() {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(18), dp(18), dp(18), dp(18));
        card.setBackground(rounded(Color.WHITE, dp(18), Color.rgb(242, 233, 208)));
        return card;
    }

    private TextView text(String value, int sp, int color, boolean bold) {
        TextView text = new TextView(this);
        text.setText(value);
        text.setTextSize(sp);
        text.setTextColor(color);
        text.setLineSpacing(dp(2), 1.0f);
        if (bold) text.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return text;
    }

    private TextView chip(String value) {
        TextView chip = text(value.toUpperCase(Locale.ROOT), 12, PRIMARY, true);
        chip.setPadding(dp(10), dp(4), dp(10), dp(4));
        chip.setBackground(rounded(SURFACE_LOW, dp(16), 0));
        return chip;
    }

    private ImageView heroIllustration() {
        ImageView image = new ImageView(this);
        image.setImageResource(getResources().getIdentifier("illustration_breastfeeding", "drawable", getPackageName()));
        image.setContentDescription("Ilustrasi ibu menyusui");
        image.setAdjustViewBounds(true);
        image.setScaleType(ImageView.ScaleType.FIT_CENTER);
        return image;
    }

    private EditText input(String hint) {
        EditText input = new EditText(this);
        input.setHint(hint);
        input.setTextColor(ON_SURFACE);
        input.setHintTextColor(OUTLINE);
        input.setSingleLine(true);
        input.setTextSize(16);
        input.setPadding(dp(14), 0, dp(14), 0);
        input.setBackground(rounded(SURFACE_LOW, dp(10), 0));
        return input;
    }

    private Button button(String label, int bg, int fg) {
        Button button = new Button(this);
        button.setText(label);
        button.setTextColor(fg);
        button.setTextSize(15);
        button.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        button.setAllCaps(false);
        button.setBackground(rounded(bg, dp(12), 0));
        return button;
    }

    private Button smallButton(String label) {
        Button button = button(label, Color.TRANSPARENT, PRIMARY);
        button.setTextSize(12);
        button.setPadding(dp(4), 0, dp(4), 0);
        return button;
    }

    private RadioButton radio(String label, boolean checked) {
        RadioButton radio = new RadioButton(this);
        radio.setId(View.generateViewId());
        radio.setText(label);
        radio.setTextColor(ON_SURFACE);
        radio.setTextSize(15);
        radio.setChecked(checked);
        return radio;
    }

    private GradientDrawable rounded(int color, int radius, int strokeColor) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setColor(color);
        drawable.setCornerRadius(radius);
        if (strokeColor != 0) drawable.setStroke(dp(1), strokeColor);
        return drawable;
    }

    private LinearLayout.LayoutParams matchWrapMargins(int left, int top, int right, int bottom) {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.setMargins(left, top, right, bottom);
        return params;
    }

    private void loadCurrentAccount() {
        if (authToken().isEmpty()) return;
        ApiClient.get(apiBaseUrl(), "/me", authToken(), new ApiClient.Callback() {
            @Override public void onSuccess(JSONObject response) {
                cacheRemoteUser(response.optJSONObject("user"));
                syncTodayActivities();
            }

            @Override public void onError(String message) {
                Toast.makeText(MainActivity.this, message, Toast.LENGTH_LONG).show();
            }
        });
    }

    private void saveRemoteSession(JSONObject response) {
        JSONObject user = response.optJSONObject("user");
        prefs.edit()
                .putBoolean("loggedIn", true)
                .putString("authToken", response.optString("token", ""))
                .putString("currentEmail", user == null ? "" : user.optString("email", ""))
                .putInt("loggedSessions", 0)
                .putInt("missedSessions", 0)
                .putString("lastBarrier", "Tidak Ada")
                .putString("lastLog", "Belum ada catatan")
                .apply();
        cacheRemoteUser(user);
        syncTodayActivities();
    }

    private void cacheRemoteUser(JSONObject user) {
        if (user == null) return;
        prefs.edit()
                .putString("currentEmail", user.optString("email", prefs.getString("currentEmail", "")))
                .putString("motherName", user.optString("motherName", "Ibu"))
                .putString("babyName", user.optString("babyName", "Bayi"))
                .putInt("babyMonths", user.optInt("babyMonths", 0))
                .putInt("targetSessions", user.optInt("targetSessions", 8))
                .putString("workStatus", user.optString("workStatus", "Sudah kembali bekerja"))
                .putInt("confidence", user.optInt("confidence", 3))
                .apply();
    }

    private void syncTodayActivities() {
        ApiClient.get(apiBaseUrl(), "/activities/today", authToken(), new ApiClient.Callback() {
            @Override public void onSuccess(JSONObject response) {
                JSONArray activities = response.optJSONArray("activities");
                int logged = 0;
                int missed = 0;
                String lastLog = "Belum ada catatan";
                String lastBarrier = "Tidak Ada";
                if (activities != null) {
                    for (int index = 0; index < activities.length(); index++) {
                        JSONObject activity = activities.optJSONObject(index);
                        if (activity == null) continue;
                        String type = activity.optString("activity_type", "");
                        if ("Terlewat".equals(type)) missed++;
                        else logged++;
                        if (index == 0) {
                            lastBarrier = activity.optString("barrier", "Tidak Ada");
                            lastLog = type + ", " + activity.optInt("duration_minutes", 0) + " menit";
                        }
                    }
                }
                prefs.edit()
                        .putInt("loggedSessions", logged)
                        .putInt("missedSessions", missed)
                        .putString("lastBarrier", lastBarrier)
                        .putString("lastLog", lastLog)
                        .apply();
                if (screen != null && "Beranda".equals(activeTab)) renderHome();
            }

            @Override public void onError(String message) { }
        });
    }

    private String apiBaseUrl() {
        return BuildConfig.API_BASE_URL.trim();
    }

    private String authToken() {
        return prefs.getString("authToken", "");
    }

    private String normalizeEmail(String value) {
        return clean(value, "").toLowerCase(Locale.ROOT);
    }

    private boolean isValidEmail(String value) {
        return value.contains("@") && value.contains(".") && value.length() >= 6 && !value.contains(" ");
    }

    private int parsePositiveInt(String value, int fallback) {
        try {
            int parsed = Integer.parseInt(clean(value, String.valueOf(fallback)));
            return parsed < 0 ? fallback : parsed;
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }

    private String selectedType(RadioButton nursing, RadioButton pumping, RadioButton missed) {
        if (missed.isChecked()) return "Terlewat";
        if (pumping.isChecked()) return "Pumping";
        return "Menyusui";
    }

    private String clean(String value, String fallback) {
        String trimmed = value == null ? "" : value.trim();
        return trimmed.isEmpty() ? fallback : trimmed;
    }

    private void hideKeyboard(View view) {
        InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        if (imm != null) imm.hideSoftInputFromWindow(view.getWindowToken(), 0);
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
