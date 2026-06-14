import { SlashCommandBuilder } from "discord.js";

export default {
    data: new SlashCommandBuilder()
        .setName("ranking")
        .setDescription("Affiche le classement COOP"),

    async execute(interaction, results) {
        if (results.length === 0)
            return interaction.reply("Aucun match enregistré.");

        const scores = {};

        for (const m of results) {
            scores[m.eq1] = (scores[m.eq1] || 0) + (m.sc1 > m.sc2 ? 1 : 0);
            scores[m.eq2] = (scores[m.eq2] || 0) + (m.sc2 > m.sc1 ? 1 : 0);
        }

        const ranking = Object.entries(scores)
            .sort((a, b) => b[1] - a[1])
            .map(([team, pts], i) => `${i + 1}. **${team}** — ${pts} pts`)
            .join("\n");

        return interaction.reply(`🏆 **Classement COOP**\n\n${ranking}`);
    }
};
