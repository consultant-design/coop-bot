import { SlashCommandBuilder } from "discord.js";
import fs from "fs";

export default {
    data: new SlashCommandBuilder()
        .setName("playergraph")
        .setDescription("Affiche un graphique ASCII de l'évolution d'un joueur")
        .addStringOption(o =>
            o.setName("joueur")
             .setDescription("Nom du joueur")
             .setRequired(true)
        ),

    async execute(interaction) {
        const player = interaction.options.getString("joueur");

        const history = JSON.parse(fs.readFileSync("./data/season-history.json"));
        const season = JSON.parse(fs.readFileSync("./data/season.json"));

        // Saison actuelle
        const currentResults = JSON.parse(fs.readFileSync("./data/results.json"));

        // Fonction pour compter les points d’un joueur dans une liste de matchs
        const getPoints = (matches) => {
            let pts = 0;
            for (const m of matches) {
                if (m.eq1 === player && m.sc1 > m.sc2) pts++;
                if (m.eq2 === player && m.sc2 > m.sc1) pts++;
            }
            return pts;
        };

        // Construire la liste des saisons
        const allSeasons = [];

        // Saisons terminées
        for (const s of history) {
            const file = `./data/results-season-${s.number}.json`;
            if (!fs.existsSync(file)) continue;

            const matches = JSON.parse(fs.readFileSync(file));
            allSeasons.push({
                number: s.number,
                points: getPoints(matches)
            });
        }

        // Saison actuelle
        allSeasons.push({
            number: season.currentSeason,
            points: getPoints(currentResults)
        });

        // Vérification
        if (allSeasons.length === 0) {
            return interaction.reply("Aucune donnée trouvée pour ce joueur.");
        }

        // Trouver le max pour l’échelle
        const max = Math.max(...allSeasons.map(s => s.points)) || 1;

        // Construire le graphique ASCII
        const graph = allSeasons
            .map(s => {
                const barLength = Math.round((s.points / max) * 12);
                const bar = "█".repeat(barLength);
                return `S${s.number} | ${bar} ${s.points} pts`;
            })
            .join("\n");

        return interaction.reply(
            `📈 **Évolution de ${player}**\n\n${graph}`
        );
    }
};
