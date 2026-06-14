import { SlashCommandBuilder } from "discord.js";
import fs from "fs";

export default {
    data: new SlashCommandBuilder()
        .setName("season")
        .setDescription("Gestion des saisons COOP")
        .addSubcommand(sub =>
            sub.setName("info")
               .setDescription("Affiche la saison actuelle")
        )
        .addSubcommand(sub =>
            sub.setName("reset")
               .setDescription("Termine la saison et démarre une nouvelle")
        )
        .addSubcommand(sub =>
            sub.setName("history")
               .setDescription("Affiche l'historique des saisons")
        ),

    async execute(interaction, results) {
        const sub = interaction.options.getSubcommand();

        const season = JSON.parse(fs.readFileSync("./data/season.json"));
        const history = JSON.parse(fs.readFileSync("./data/season-history.json"));

        // ============================
        // /season info
        // ============================
        if (sub === "info") {
            return interaction.reply(
                `📅 Saison actuelle : **${season.currentSeason}**\n` +
                `📊 Matchs joués : **${results.length}**`
            );
        }

        // ============================
        // /season history
        // ============================
        if (sub === "history") {
            if (history.length === 0)
                return interaction.reply("Aucune saison terminée pour le moment.");

            const text = history
                .map(s => `Saison **${s.number}** — ${s.matches} matchs`)
                .join("\n");

            return interaction.reply(`📚 **Historique des saisons**\n\n${text}`);
        }

        // ============================
        // /season reset
        // ============================
        if (sub === "reset") {

            // 1️⃣ Sauvegarde des résultats de la saison dans un fichier séparé
            fs.writeFileSync(
                `./data/results-season-${season.currentSeason}.json`,
                JSON.stringify(results, null, 2)
            );

            // 2️⃣ Ajout de la saison terminée dans l'historique
            history.push({
                number: season.currentSeason,
                matches: results.length,
                endedAt: Date.now()
            });

            fs.writeFileSync("./data/season-history.json", JSON.stringify(history, null, 2));

            // 3️⃣ Nouvelle saison
            season.currentSeason++;
            season.startedAt = Date.now();

            fs.writeFileSync("./data/season.json", JSON.stringify(season, null, 2));

            // 4️⃣ Reset des résultats
            fs.writeFileSync("./data/results.json", "[]");

            return interaction.reply(
                `🔄 Saison **${season.currentSeason - 1}** terminée !\n` +
                `🚀 Nouvelle saison lancée : **${season.currentSeason}**`
            );
        }
    }
};
