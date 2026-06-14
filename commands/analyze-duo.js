import { SlashCommandBuilder } from "discord.js";
import fs from "fs";

export default {
    data: new SlashCommandBuilder()
        .setName("analyzeduo")
        .setDescription("Analyse IA d'un duo")
        .addStringOption(o =>
            o.setName("joueur1")
             .setDescription("Premier joueur")
             .setRequired(true)
        )
        .addStringOption(o =>
            o.setName("joueur2")
             .setDescription("Deuxième joueur")
             .setRequired(true)
        ),

    async execute(interaction) {
        const p1 = interaction.options.getString("joueur1");
        const p2 = interaction.options.getString("joueur2");

        const results = JSON.parse(fs.readFileSync("./data/results.json"));

        // Récupérer les matchs où les deux joueurs sont ensemble
        const duoMatches = results.filter(
            m =>
                (m.eq1 === p1 && m.eq2 === p2) ||
                (m.eq1 === p2 && m.eq2 === p1)
        );

        if (duoMatches.length === 0) {
            return interaction.reply(`Aucun match trouvé pour le duo **${p1} & ${p2}**`);
        }

        // Stats duo
        let wins = 0;
        let losses = 0;
        let streak = 0;
        let bestStreak = 0;

        for (const m of duoMatches) {
            const isWin = m.sc1 > m.sc2;
            if (isWin) {
                wins++;
                streak++;
                if (streak > bestStreak) bestStreak = streak;
            } else {
                losses++;
                streak = 0;
            }
        }

        const total = wins + losses;
        const ratio = total > 0 ? ((wins / total) * 100).toFixed(1) : 0;

        // Style de jeu
        let style = "Inconnu";
        if (bestStreak >= 4) style = "Clutch";
        else if (ratio >= 65) style = "Agressif";
        else if (ratio >= 50) style = "Stable";
        else if (ratio < 40) style = "Irrégulier";

        // Forces
        const forces = [];
        if (bestStreak >= 4) forces.push("Excellentes séries de victoires");
        if (ratio >= 60) forces.push("Très bon ratio ensemble");
        if (wins >= losses) forces.push("Bonne synergie globale");
        if (total >= 10) forces.push("Duo très actif");

        // Faiblesses
        const weaknesses = [];
        if (ratio < 45) weaknesses.push("Ratio faible");
        if (bestStreak <= 1) weaknesses.push("Manque de constance");
        if (losses > wins) weaknesses.push("Plus de défaites que de victoires");

        // Conseils IA
        const tips = [];
        if (ratio < 50) tips.push("Travaillez la régularité");
        if (bestStreak <= 1) tips.push("Évitez les longues sessions");
        if (losses > wins) tips.push("Jouez contre des duos plus faibles pour reprendre confiance");
        if (ratio >= 60) tips.push("Continuez sur cette lancée, c'est solide");

        return interaction.reply(
            `🤝 **Analyse IA du duo ${p1} & ${p2}**\n\n` +
            `🎮 **Style :** ${style}\n\n` +
            `🏆 **Stats du duo**\n` +
            `• Victoires : **${wins}**\n` +
            `• Défaites : **${losses}**\n` +
            `• Ratio : **${ratio}%**\n` +
            `• Meilleure série : **${bestStreak}**\n` +
            `• Matchs joués : **${total}**\n\n` +
            `💪 **Forces :**\n${forces.map(f => `• ${f}`).join("\n") || "Aucune"}\n\n` +
            `⚠️ **Faiblesses :**\n${weaknesses.map(w => `• ${w}`).join("\n") || "Aucune"}\n\n` +
            `🧠 **Conseils IA :**\n${tips.map(t => `• ${t}`).join("\n") || "Aucun conseil disponible"}`
        );
    }
};
