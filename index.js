// index.js
import { Client, GatewayIntentBits, Collection } from "discord.js";
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import dotenv from "dotenv";
dotenv.config();

import * as DataStore from "./commands/utils/data-store.js";

// ===============================
// 1. INITIALISATION DU CLIENT
// ===============================
const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// ===============================
// 2. CHARGEMENT DES DONNÉES JSON (via data-store)
// ===============================
let results = [];
try {
  results = await DataStore.getResultsRef();
} catch (err) {
  console.error("Erreur chargement results:", err);
  results = [];
}

// Optionnel : démarrer un autosave (désactive si tu veux tout contrôler manuellement)
const stopAutoSave = DataStore.startAutoSave(5000);

// Expose save function pour les commandes si besoin
client.saveResults = async () => {
  try {
    await DataStore.saveResults();
  } catch (e) {
    console.error("Erreur saveResults:", e);
  }
};

// ===============================
// 3. CHARGEMENT DES COMMANDES
// ===============================
client.commands = new Collection();

async function loadCommands(folder) {
  const files = fs.readdirSync(folder);

  for (const file of files) {
    const full = path.join(folder, file);

    if (fs.lstatSync(full).isDirectory()) {
      await loadCommands(full);
    } else if (file.endsWith(".js")) {
      const fileUrl = pathToFileURL(full).href;
      const cmd = (await import(fileUrl)).default;

      if (!cmd?.data) {
        console.log(`⏭️ Ignoré : ${file}`);
        continue;
      }

      client.commands.set(cmd.data.name, cmd);
      console.log(`✔️ Commande chargée : ${cmd.data.name}`);
    }
  }
}

await loadCommands("./commands");

// ===============================
// 4. BOT CONNECTÉ
// ===============================
client.once("ready", () => {
  console.log(`Connecté en tant que ${client.user.tag}`);
});

// ===============================
// 5. GESTION DES COMMANDES
// ===============================
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const cmd = client.commands.get(interaction.commandName);
  if (!cmd) return;

  try {
    await cmd.execute(interaction, results);
  } catch (err) {
    console.error("❌ Erreur commande :", err);
    try {
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply({ content: "❌ Une erreur est survenue." });
      } else {
        await interaction.reply({ content: "❌ Une erreur est survenue.", ephemeral: true });
      }
    } catch {}
  }
});

// ===============================
// 6. CONNEXION DU BOT
// ===============================
client.login(process.env.TOKEN);
