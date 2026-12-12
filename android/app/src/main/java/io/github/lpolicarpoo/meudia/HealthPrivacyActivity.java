package io.github.lpolicarpoo.meudia;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/** O Android exige uma tela que explique o uso dos dados de saúde: abre a nossa Política de Privacidade. */
public class HealthPrivacyActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://lpolicarpoo.github.io/meu-dia/privacidade.html")));
        } catch (ActivityNotFoundException e) {
            // sem navegador instalado: não há o que abrir
        }
        finish();
    }
}
