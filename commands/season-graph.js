import { SlashCommandBuilder } from "discord.js";
import fs from "fs";

export default {
    data: new SlashCommandBuilder()
        .setName("seasongraph")
        .setDescription("Affiche un graphique ASCII de l'évolution des saisons"),

    async execute(interaction) {
        const history = JSON.parse(fs.readFileSync("./data/season-history.json"));
        const season = JSON.parse(fs.readFileSync("./data/season.json"));

        // Inclure la saison actuelle dans le graphique
        const currentMatches = JSON.parse(fs.readFileSync("./data/results.json")).length;

        const allSeasons = [
            ...history.map(s => ({ number: s.number, matches: s.matches })),
            { number: season.currentSeason, matches: currentMatches }
        ];

        if (allSeasons.length === 0) {
            return interaction.reply("Aucune saison enregistrée.");
        }

        // Trouver la valeur max pour échelle
        const max = Math.max(...allSeasons.map(s => s.matches)) || 1;

        // Construire le graphique ASCII
        const graph = allSeasons
            .map(s => {
                const barLength = Math.round((s.matches / max) * 12); // 12 blocs max
                const bar = "█".repeat(barLength);
                return `S${s.number} | ${bar} ${s.matches} pts`;
            })
            .join("\n");

        return interaction.reply(
            `📈 **Évolution des saisons**\n\n${graph}`
        );
    }
};
