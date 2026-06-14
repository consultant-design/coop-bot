// commands/utils/postmatch.js
export function generatePostMatch(eq1, sc1, eq2, sc2) {
    const titles = [
        `${eq1} frappe fort !`,
        `${eq2} surpris par l’intensité !`,
        `Un match qui restera dans les mémoires`,
        `Un duel intense entre ${eq1} et ${eq2}`,
        `${eq1} impose son rythme`,
        `${eq2} n’a pas démérité`
    ];

    const analyses = [
        "Une maîtrise tactique impressionnante du début à la fin.",
        "Un match équilibré mais décidé sur des détails.",
        "Une intensité rare, les deux équipes ont tout donné.",
        "Une domination physique et mentale.",
        "Un réalisme froid devant le but."
    ];

    const moments = [
        "Le but qui change tout.",
        "Une action collective magnifique.",
        "Un arrêt décisif qui a tout basculé.",
        "Une erreur défensive fatale.",
        "Un contre éclair parfaitement exécuté."
    ];

    const quotes = [
        "On a joué simple, efficace.",
        "On savait qu’on pouvait faire la différence.",
        "On n’a rien lâché.",
        "On doit encore progresser.",
        "C’était un match intense."
    ];

    const title = titles[Math.floor(Math.random() * titles.length)];
    const analysis = analyses[Math.floor(Math.random() * analyses.length)];
    const moment = moments[Math.floor(Math.random() * moments.length)];
    const quote1 = quotes[Math.floor(Math.random() * quotes.length)];
    const quote2 = quotes[Math.floor(Math.random() * quotes.length)];
    const note = (6 + Math.random() * 3).toFixed(1);

    // Texte simple (fallback)
    const text = (
        `🎙️ **Conférence d’après‑match**\n\n` +
        `📰 **Titre :** *${title}*\n\n` +
        `📊 **Résultat :**\n` +
        `**${eq1} ${sc1} — ${sc2} ${eq2}**\n\n` +
        `🧠 **Analyse :** ${analysis}\n\n` +
        `🎯 **Moment clé :** ${moment}\n\n` +
        `🎤 **Déclarations :**\n` +
        `• ${eq1} : “${quote1}”\n` +
        `• ${eq2} : “${quote2}”\n\n` +
        `📈 **Note du match :** ${note}/10`
    );

    // Données pour embed si besoin
    const embedData = {
        title: "🎙️ Conférence d’après‑match",
        headline: title,
        result: `**${eq1} ${sc1} — ${sc2} ${eq2}**`,
        analysis,
        moment,
        declarations: `• ${eq1} : "${quote1}"\n• ${eq2} : "${quote2}"`,
        note
    };

    return { text, embedData };
}
