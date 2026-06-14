// commands/result.js
import { SlashCommandBuilder, EmbedBuilder, PermissionsBitField } from "discord.js";
import * as DataStore from "./utils/data-store.js";

export default {
  data: new SlashCommandBuilder()
    .setName("result")
    .setDescription("Enregistre un résultat de match COOP")
    .addStringOption(o =>
      o.setName("eq1")
       .setDescription("Nom du premier joueur")
       .setRequired(true)
    )
    .addIntegerOption(o =>
      o.setName("sc1")
       .setDescription("Score du premier joueur")
       .setRequired(true)
    )
    .addStringOption(o =>
      o.setName("eq2")
       .setDescription("Nom du deuxième joueur")
       .setRequired(true)
    )
    .addIntegerOption(o =>
      o.setName("sc2")
       .setDescription("Score du deuxième joueur")
       .setRequired(true)
    ),

  /**
   * @param {import("discord.js").CommandInteraction} interaction
   * @param {Array} results - tableau partagé en mémoire (référence DataStore)
   */
  async execute(interaction, results) {
    const eq1 = interaction.options.getString("eq1");
    const sc1 = interaction.options.getInteger("sc1");
    const eq2 = interaction.options.getString("eq2");
    const sc2 = interaction.options.getInteger("sc2");

    if (eq1 === eq2) {
      return interaction.reply({ content: "❌ Les deux joueurs doivent être différents.", ephemeral: true });
    }

    const match = {
      eq1,
      sc1,
      eq2,
      sc2,
      timestamp: Date.now()
    };

    // Ajouter en mémoire (results est la référence fournie par index.js)
    results.push(match);

    // Marquer dirty et sauvegarder via DataStore
    try {
      DataStore.markDirty();
      await DataStore.saveResults();
    } catch (err) {
      console.error("Erreur écriture results.json via DataStore :", err);
      return interaction.reply({ content: "❌ Erreur lors de la sauvegarde du résultat.", ephemeral: true });
    }

    // Réponse immédiate à l'auteur
    await interaction.reply({
      content: `📌 **Résultat enregistré :**\n**${eq1} ${sc1} — ${sc2} ${eq2}**`,
      ephemeral: false
    });

    // Génération de la conférence d'après-match (utilise ton util postmatch si présent)
    try {
      // Import dynamique pour éviter cycle si postmatch absent
      const { generatePostMatch } = await import("./utils/postmatch.js").then(m => m).catch(() => ({ generatePostMatch: null }));
      const { text, embedData } = generatePostMatch ? generatePostMatch(eq1, sc1, eq2, sc2) : { text: `**${eq1} ${sc1} — ${sc2} ${eq2}**`, embedData: null };

      const CHANNEL_ID = process.env.POSTMATCH_CHANNEL_ID || "ID_DU_SALON_CONFERENCE";
      const channel = interaction.client.channels.cache.get(CHANNEL_ID);

      if (!channel) {
        console.log("⚠️ Salon de conférence introuvable. Vérifie l'ID :", CHANNEL_ID);
        return;
      }

      // Vérifier permissions
      const perms = channel.permissionsFor(interaction.client.user);
      if (!perms || !perms.has(PermissionsBitField.Flags.SendMessages)) {
        console.log("⚠️ Le bot n'a pas la permission d'envoyer des messages dans le salon :", CHANNEL_ID);
        return;
      }

      // Envoi embed si possible
      if (embedData) {
        try {
          const embed = new EmbedBuilder()
            .setTitle(embedData.title || "🎙️ Conférence d’après‑match")
            .setDescription(embedData.headline ? `*${embedData.headline}*` : "")
            .addFields(
              { name: "Résultat", value: embedData.result || `**${eq1} ${sc1} — ${sc2} ${eq2}**`, inline: false },
              { name: "Analyse", value: embedData.analysis || "Aucune analyse disponible", inline: false },
              { name: "Moment clé", value: embedData.moment || "—", inline: false },
              { name: "Déclarations", value: embedData.declarations || "—", inline: false }
            )
            .setFooter({ text: `Note : ${embedData.note || "N/A"}/10` })
            .setColor("#2b2d31");

          await channel.send({ embeds: [embed] });
        } catch (embedErr) {
          console.log("Embed failed, envoi du texte brut :", embedErr);
          await channel.send(text);
        }
      } else {
        await channel.send(text);
      }

    } catch (err) {
      console.log("Erreur génération/envoi conférence :", err);
    }
  }
};
