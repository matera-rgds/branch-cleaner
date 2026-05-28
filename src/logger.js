export function createLogger({ json }) {
  return json ? createJsonLogger() : createTextLogger();
}

function createTextLogger() {
  return {
    info(message, meta) {
      if (meta) {
        console.log(`[INFO] ${message}`, meta);
      } else {
        console.log(`[INFO] ${message}`);
      }
    },

    skipProtected(branch) {
      console.log(`[SKIP][PROTECTED] ${branch}`);
    },

    skipRegexProtected(branch) {
      console.log(`[SKIP][WHITELIST_REGEX] ${branch}`);
    },

    skipByMode(branch, reason) {
      console.log(`[SKIP][MODE:${reason}] ${branch}`);
    },

    skipNoDate(branch) {
      console.log(`[SKIP][NO_DATE] ${branch}`);
    },

    keep(branch, date) {
      console.log(`[KEEP] ${branch} | última atualização: ${date.toISOString()}`);
    },

    candidate(branch, date, reason) {
      console.log(
        `[CANDIDATE][${reason}] ${branch} | última atualização: ${date?.toISOString?.() || ""}`
      );
    },

    deleted(branch) {
      console.log(`[DELETED] ${branch}`);
    },

    error(branch, error) {
      console.error(`[ERROR] ${branch} | ${error?.message || error}`);
    },

    summary(result) {
      console.log("--------------------------------------------------");
      console.log("Resumo final:");
      console.log(`- Repositório: ${result.repository}`);
      console.log(`- Modo: ${result.mode}`);
      console.log(`- Dry-run: ${result.dryRun ? "SIM" : "NÃO"}`);
      console.log(`- Data limite: ${result.thresholdDate}`);
      console.log(`- Branches analisadas: ${result.scanned}`);
      console.log(`- Branches protegidas: ${result.protected}`);
      console.log(`- Elegíveis: ${result.eligible}`);
      console.log(`- Mantidas: ${result.kept}`);
      console.log(`- Removidas: ${result.deleted}`);
      console.log(`- Erros: ${result.errors}`);
      console.log(`- Cancelada: ${result.cancelled ? "SIM" : "NÃO"}`);
      if (result.csvReportPath) {
        console.log(`- Relatório CSV: ${result.csvReportPath}`);
      }
    }
  };
}

function createJsonLogger() {
  return {
    info(message, meta) {
      console.log(JSON.stringify({ level: "info", message, meta }));
    },

    skipProtected(branch) {
      console.log(JSON.stringify({ level: "info", action: "skip-protected", branch }));
    },

    skipRegexProtected(branch) {
      console.log(JSON.stringify({ level: "info", action: "skip-whitelist-regex", branch }));
    },

    skipByMode(branch, reason) {
      console.log(JSON.stringify({ level: "info", action: "skip-by-mode", branch, reason }));
    },

    skipNoDate(branch) {
      console.log(JSON.stringify({ level: "info", action: "skip-no-date", branch }));
    },

    keep(branch, date) {
      console.log(JSON.stringify({
        level: "info",
        action: "keep",
        branch,
        lastUpdate: date.toISOString()
      }));
    },

    candidate(branch, date, reason) {
      console.log(JSON.stringify({
        level: "info",
        action: "candidate-delete",
        branch,
        reason,
        lastUpdate: date ? date.toISOString() : ""
      }));
    },

    deleted(branch) {
      console.log(JSON.stringify({ level: "info", action: "deleted", branch }));
    },

    error(branch, error) {
      console.log(JSON.stringify({
        level: "error",
        action: "error",
        branch,
        error: error?.message || String(error)
      }));
    },

    summary(result) {
      console.log(JSON.stringify({ level: "summary", ...result }, null, 2));
    }
  };
}