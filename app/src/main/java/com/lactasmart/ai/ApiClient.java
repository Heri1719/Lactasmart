package com.lactasmart.ai;

import android.os.Handler;
import android.os.Looper;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class ApiClient {
    public interface Callback {
        void onSuccess(JSONObject response);
        void onError(String message);
        default void onHttpError(int status, JSONObject response, String message) {
            onError(message);
        }
    }

    private static final ExecutorService EXECUTOR = Executors.newFixedThreadPool(3);
    private static final Handler MAIN = new Handler(Looper.getMainLooper());

    public static void post(String baseUrl, String path, JSONObject body, String token, Callback callback) {
        request("POST", baseUrl, path, body, token, callback);
    }

    public static void get(String baseUrl, String path, String token, Callback callback) {
        request("GET", baseUrl, path, null, token, callback);
    }

    public static void delete(String baseUrl, String path, String token, Callback callback) {
        request("DELETE", baseUrl, path, null, token, callback);
    }

    private static void request(String method, String baseUrl, String path, JSONObject body, String token, Callback callback) {
        EXECUTOR.execute(() -> {
            HttpURLConnection connection = null;
            try {
                URL url = new URL(trimSlash(baseUrl) + path);
                connection = (HttpURLConnection) url.openConnection();
                connection.setRequestMethod(method);
                connection.setConnectTimeout(10000);
                connection.setReadTimeout(15000);
                connection.setRequestProperty("Accept", "application/json");
                connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                if (token != null && !token.isEmpty()) {
                    connection.setRequestProperty("Authorization", "Bearer " + token);
                }
                if (body != null) {
                    connection.setDoOutput(true);
                    try (OutputStream output = connection.getOutputStream()) {
                        output.write(body.toString().getBytes(StandardCharsets.UTF_8));
                    }
                }

                int status = connection.getResponseCode();
                InputStream stream = status >= 200 && status < 300 ? connection.getInputStream() : connection.getErrorStream();
                String raw = read(stream);
                JSONObject response = raw.isEmpty() ? new JSONObject() : new JSONObject(raw);
                if (status >= 200 && status < 300) {
                    MAIN.post(() -> callback.onSuccess(response));
                } else {
                    String message = response.optString("message", "Permintaan gagal (" + status + ").");
                    MAIN.post(() -> callback.onHttpError(status, response, message));
                }
            } catch (Exception error) {
                MAIN.post(() -> callback.onError("Tidak dapat terhubung ke server. Periksa alamat server dan jaringan."));
            } finally {
                if (connection != null) connection.disconnect();
            }
        });
    }

    private static String trimSlash(String value) {
        String trimmed = value == null ? "" : value.trim();
        while (trimmed.endsWith("/")) trimmed = trimmed.substring(0, trimmed.length() - 1);
        return trimmed;
    }

    private static String read(InputStream stream) throws Exception {
        if (stream == null) return "";
        StringBuilder result = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) result.append(line);
        }
        return result.toString();
    }
}
