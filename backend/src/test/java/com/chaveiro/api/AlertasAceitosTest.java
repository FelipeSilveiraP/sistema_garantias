package com.chaveiro.api;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/**
 * Alertas de seguranca do Spring aceitos em osv-scanner.toml porque o sistema NAO usa o recurso
 * afetado. Se alguem passar a usar, este teste falha e o alerta precisa ser revisto.
 */
class AlertasAceitosTest {

    private static String codigoDoServidor() throws IOException {
        try (Stream<Path> arquivos = Files.walk(Path.of("src/main/java"))) {
            List<Path> java = arquivos.filter(p -> p.toString().endsWith(".java")).toList();
            StringBuilder tudo = new StringBuilder();
            for (Path p : java) tudo.append(Files.readString(p)).append('\n');
            return tudo.toString();
        }
    }

    @Test
    void cve202659281_naoMostraErrosDeFormularioEmHtml() throws IOException {
        // GHSA-549f-4rpc-3rw9 (XSS via EscapedErrors): so afeta quem usa Errors/BindingResult com
        // escape HTML e getFieldErrors()/getFieldError() sem argumento. O servidor responde so JSON.
        assertThat(codigoDoServidor())
                .doesNotContain("EscapedErrors")
                .doesNotContain("BindingResult")
                .doesNotContain("springframework.validation.Errors")
                .doesNotContain("getFieldErrors()")
                .doesNotContain("getFieldError()");
    }

    @Test
    void servidorSoTemRestController() throws IOException {
        // sem paginas montadas pelo servidor (views/templates): XsltView, SSE com views e erros em HTML ficam de fora
        String codigo = codigoDoServidor();
        assertThat(codigo).doesNotContain("import org.springframework.stereotype.Controller;")
                .doesNotContain("XsltView")
                .doesNotContain("SseEmitter")
                .doesNotContain("ModelAndView");
    }
}
