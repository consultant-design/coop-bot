// commands/reset.js
import { SlashCommandBuilder, PermissionsBitField } from "discord.js";
import fs from "fs";
import path from "path";
import * as DataStore from "./utils/data-store.js";

const DATA_FILE = path.resolve(process.cwd(), "data", "results.json");
const BACKUP_DIR = path.resolve(process.cwd(), "data", "backups");

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function backupFile(filePath) {
  try {
    ensureDir(BACKUP_DIR);
    const now = new Date().toISOString().replace(/[:.]/g, "-");
    const base = path.basename(filePath);
    const dest = path.join(BACKUP_DIR, `${base}.${now}.bak`);
    if (fs.existsSync(filePath)) fs.copyFileSync(filePath, dest);
    return dest;
  } catch (err) {
    console.error("Backup failed:", err);
    return null;
  }
}

export default {
  data: new SlashCommandBuilder()
    .setName("reset")
    .setDescription("Réinitialise les résultats (vide data/results.json)")
    .addBooleanOption(o =>
      o.setName("confirm")
       .setDescription("Confirme la réinitialisation")
       .setRequired(true)
    ),

  async execute(interaction, results) {
    const confirm = interaction.options.getBoolean("confirm");

    const memberPerms = interaction.member?.permissions;
    if (!memberPerms || !memberPerms.has(PermissionsBitField.Flags.ManageGuild)) {
      return interaction.reply({ content: "❌ Vous n'avez pas la permission d'exécuter cette commande.", ephemeral: true });
    }

    if (!confirm) {
      return interaction.reply({ content: "❌ Réinitialisation annulée. Passez confirm:true pour confirmer.", ephemeral: true });
    }

    const backupPath = backupFile(DATA_FILE);

    try {
      // Utiliser DataStore pour vider mémoire + sauvegarde atomique
      await DataStore.clearResultsAndSave();
    } catch (err) {
      console.error("Erreur clearResultsAndSave:", err);
      return interaction.reply({ content: "❌ Échec lors de la réinitialisation du fichier.", ephemeral: true });
    }

    // Si un tableau results est fourni en mémoire, le vider aussi (sécurité)
    try {
      if (Array.isArray(results)) results.length = 0;
    } catch (err) {
      console.warn("Impossible de vider le tableau results en mémoire :", err);
    }

    const backupMsg = backupPath ? `Backup créé : \`${backupPath}\`.` : "Aucun backup trouvé (nouveau fichier créé).";
    return interaction.reply({ content: `✅ Réinitialisation effectuée.\n${backupMsg}`, ephemeral: true });
  }
};
