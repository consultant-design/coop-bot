// commands/analyze-team.js
import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import fs from "fs";

export default {
  data: new SlashCommandBuilder()
    .setName("analyzeteam")
    .setDescription("Analyse avancée d'un duo ou d'une équipe")
    .addStringOption(o =>
      o.setName("joueur1")
       .setDescription("Premier joueur ou équipe (séparateur + pour plusieurs noms)")
       .setRequired(true)
    )
    .addStringOption(o =>
      o.setName("joueur2")
       .setDescription("Deuxième joueur (optionnel pour duo)")
       .setRequired(false)
    )
    .addBooleanOption(o =>
      o.setName("dm")
       .setDescription("Recevoir le rapport détaillé en DM")
       .setRequired(false)
    ),

  /**
   * @param {import("discord.js").CommandInteraction} interaction
   */
  async execute(interaction) {
    const raw1 = interaction.options.getString("joueur1");
    const raw2 = interaction.options.getString("joueur2");
    const sendDm = interaction.options.getBoolean("dm") || false;

    // Lecture des résultats
    let results = [];
    try {
      results = JSON.parse(fs.readFileSync("./data/results.json", "utf-8") || "[]");
    } catch (err) {
      console.error("Impossible de lire ./data/results.json :", err);
      return interaction.reply({ content: "❌ Erreur lecture des données.", ephemeral: true });
    }

    // Normaliser entrées
    const players = [];
    if (raw1.includes("+")) {
      raw1.split("+").map(s => s.trim()).filter(Boolean).forEach(p => players.push(p));
    } else {
      players.push(raw1.trim());
    }
    if (raw2) players.push(raw2.trim());

    // Si plus de 4 joueurs, limiter pour lisibilité
    if (players.length > 4) {
      return interaction.reply({ content: "❌ Limite : analyse jusqu'à 4 joueurs maximum.", ephemeral: true });
    }

    // Fonctions utilitaires
    const isPlayerInMatch = (m, p) => m.eq1 === p || m.eq2 === p;
    const isTeamInMatch = (m, team) => {
      // team is array of player names
      return team.every(p => isPlayerInMatch(m, p));
    };

    // Construire équipe cible
    const team = players;

    // Filtrer matchs où au moins un membre a joué
    const relevantMatches = results.filter(m => team.some(p => isPlayerInMatch(m, p)));

    if (relevantMatches.length === 0) {
      return interaction.reply({ content: `Aucun match trouvé pour ${team.join(" & ")}`, ephemeral: true });
    }

    // Calculs principaux
    let teamMatches = results.filter(m => {
      // match counts for team when all team members are present (duo/équipe)
      return team.every(p => isPlayerInMatch(m, p));
    });

    // Si duo et pas assez de matchs ensemble, on analysera aussi la synergie individuelle
    const totalTogether = teamMatches.length;

    // Victoires et défaites ensemble
    let winsTogether = 0;
    let lossesTogether = 0;
    let marginSum = 0;
    let streak = 0;
    let bestStreak = 0;
    let currentStreakSign = null;

    for (const m of teamMatches) {
      // déterminer score de l'équipe vs adversaires
      // on considère que si l'équipe occupe eq1 positions partiellement, on calcule la somme des scores des membres
      // Simplification : si duo, on compare sc1 vs sc2 directly based on which side contains team members
      let teamIsSide1 = team.every(p => m.eq1 === team[0] || m.eq1 === team[0] || m.eq1 === team[0]); // fallback
      // Simpler approach: detect if any team member is eq1 and any team member is eq2 -> for duo exact match we already filtered
      // For duo exact match, check which side matches first member
      let isWin = false;
      if (team.length === 1) {
        // single player
        isWin = (m.eq1 === team[0] && m.sc1 > m.sc2) || (m.eq2 === team[0] && m.sc2 > m.sc1);
        marginSum += Math.abs(m.sc1 - m.sc2);
      } else if (team.length === 2) {
        // duo: check if both players are on same side
        const side1HasAll = team.every(p => m.eq1 === p || m.eq1 === p); // fallback, but we filtered exact matches earlier
        // simpler: if m.eq1 equals one of team and m.eq2 equals the other, then we know sides
        if ((m.eq1 === team[0] && m.eq2 === team[1]) || (m.eq1 === team[1] && m.eq2 === team[0])) {
          // team is split across sides (rare if team is duo playing together) — treat as not together
          continue;
        }
        // For duoMatches we filtered exact matches where both players are present; determine which side they were on
        const teamOnSide1 = team.every(p => m.eq1 === p || m.eq1 === p); // fallback
        // fallback robust method: check membership by comparing names to eq1 and eq2 arrays
        const side1Players = [m.eq1];
        const side2Players = [m.eq2];
        const teamOn1 = team.every(p => side1Players.includes(p));
        const teamOn2 = team.every(p => side2Players.includes(p));
        if (teamOn1) {
          isWin = m.sc1 > m.sc2;
          marginSum += Math.abs(m.sc1 - m.sc2);
        } else if (teamOn2) {
          isWin = m.sc2 > m.sc1;
          marginSum += Math.abs(m.sc1 - m.sc2);
        } else {
          // fallback: skip ambiguous
          continue;
        }
      } else {
        // team of 3 or 4: skip complex side detection, approximate by checking if sum of scores of team side > other
        // Not implemented complex parsing; treat as neutral
        continue;
      }

      if (isWin) {
        winsTogether++;
        if (currentStreakSign !== "win") {
          currentStreakSign = "win";
          streak = 1;
        } else {
          streak++;
        }
      } else {
        lossesTogether++;
        if (currentStreakSign !== "loss") {
          currentStreakSign = "loss";
          streak = 1;
        } else {
          streak++;
        }
      }
      if (streak > bestStreak) bestStreak = streak;
    }

    const totalTogetherPlayed = winsTogether + lossesTogether;
    const winrateTogether = totalTogetherPlayed > 0 ? Math.round((winsTogether / totalTogetherPlayed) * 1000) / 10 : 0;
    const avgMargin = totalTogetherPlayed > 0 ? Math.round((marginSum / totalTogetherPlayed) * 10) / 10 : 0;

    // Statistiques individuelles et synergie
    const individualStats = {};
    for (const p of team) {
      const pMatches = results.filter(m => isPlayerInMatch(m, p));
      let pWins = 0;
      let pLosses = 0;
      let pMarginSum = 0;
      for (const m of pMatches) {
        const isWin = (m.eq1 === p && m.sc1 > m.sc2) || (m.eq2 === p && m.sc2 > m.sc1);
        if (isWin) pWins++; else pLosses++;
        pMarginSum += Math.abs(m.sc1 - m.sc2);
      }
      const pTotal = pWins + pLosses;
      individualStats[p] = {
        played: pTotal,
        wins: pWins,
        losses: pLosses,
        winrate: pTotal > 0 ? Math.round((pWins / pTotal) * 1000) / 10 : 0,
        avgMargin: pTotal > 0 ? Math.round((pMarginSum / pTotal) * 10) / 10 : 0
      };
    }

    // Suggest partners based on compatibility score
    // Compatibility = times played together * winrate together * (1 + avgMargin/10)
    const playersPool = Array.from(new Set(results.flatMap(m => [m.eq1, m.eq2])));
    const compatibility = {};
    for (const candidate of playersPool) {
      if (team.includes(candidate)) continue;
      // compute duo stats between candidate and each team member, average them
      let combinedPlayed = 0;
      let combinedWins = 0;
      let combinedMargin = 0;
      for (const member of team) {
        const duoMatches = results.filter(m =>
          (m.eq1 === member && m.eq2 === candidate) || (m.eq1 === candidate && m.eq2 === member)
        );
        const duoPlayed = duoMatches.length;
        let duoWins = 0;
        let duoMargin = 0;
        for (const dm of duoMatches) {
          const duoIsWin = (dm.eq1 === member && dm.sc1 > dm.sc2) || (dm.eq2 === member && dm.sc2 > dm.sc1);
          if (duoIsWin) duoWins++;
          duoMargin += Math.abs(dm.sc1 - dm.sc2);
        }
        combinedPlayed += duoPlayed;
        combinedWins += duoWins;
        combinedMargin += duoMargin;
      }
      if (combinedPlayed === 0) continue;
      const duoWinrate = combinedWins / combinedPlayed;
      const score = combinedPlayed * duoWinrate * (1 + (combinedMargin / combinedPlayed) / 10);
      compatibility[candidate] = { candidate, combinedPlayed, combinedWins, duoWinrate: Math.round(duoWinrate * 1000) / 10, score };
    }

    const suggestedPartners = Object.values(compatibility)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    // Performance par saison
    let seasonStats = {};
    try {
      const seasons = JSON.parse(fs.readFileSync("./data/season-history.json", "utf-8") || "[]");
      // map season numbers to matches count for team
      for (const s of seasons) {
        seasonStats[s.number] = { played: 0, wins: 0, losses: 0 };
      }
      // fallback current season if none
      if (Object.keys(seasonStats).length === 0) seasonStats["current"] = { played: 0, wins: 0, losses: 0 };
    } catch (err) {
      seasonStats = { current: { played: 0, wins: 0, losses: 0 } };
    }

    // assign matches to seasons by timestamp ranges if available in season-history
    // simple approach: if season-history has endedAt, use endedAt to bucket; otherwise put in current
    let seasonBuckets = [];
    try {
      const seasons = JSON.parse(fs.readFileSync("./data/season-history.json", "utf-8") || "[]");
      // build ranges
      for (let i = 0; i < seasons.length; i++) {
        const s = seasons[i];
        const start = s.startedAt || (i === 0 ? 0 : seasons[i - 1].endedAt || 0);
        const end = s.endedAt || Date.now();
        seasonBuckets.push({ number: s.number, start, end });
      }
      if (seasonBuckets.length === 0) seasonBuckets.push({ number: "current", start: 0, end: Date.now() });
    } catch (err) {
      seasonBuckets = [{ number: "current", start: 0, end: Date.now() }];
    }

    for (const m of teamMatches) {
      const ts = m.timestamp || Date.now();
      const bucket = seasonBuckets.find(b => ts >= b.start && ts <= b.end) || seasonBuckets[seasonBuckets.length - 1];
      const key = bucket.number;
      if (!seasonStats[key]) seasonStats[key] = { played: 0, wins: 0, losses: 0 };
      seasonStats[key].played++;
      // determine win for team in this match (reuse earlier logic)
      const isWin = (m.eq1 === team[0] && m.sc1 > m.sc2) || (m.eq2 === team[0] && m.sc2 > m.sc1) || (team.length === 2 && ((m.eq1 === team[0] && m.eq2 === team[1] && m.sc1 > m.sc2) || (m.eq1 === team[1] && m.eq2 === team[0] && m.sc2 > m.sc1)));
      if (isWin) seasonStats[key].wins++; else seasonStats[key].losses++;
    }

    // Build embed summary
    const title = team.length === 1 ? `Analyse avancée de ${team[0]}` : `Analyse avancée de ${team.join(" & ")}`;
    const embed = new EmbedBuilder()
      .setTitle(title)
      .setColor("#2b2d31")
      .addFields(
        { name: "Matchs ensemble", value: `${totalTogetherPlayed}`, inline: true },
        { name: "Winrate ensemble", value: `${winrateTogether}%`, inline: true },
        { name: "Marge moyenne", value: `${avgMargin}`, inline: true }
      );

    // Add individual stats
    for (const p of team) {
      const s = individualStats[p];
      embed.addFields({ name: `Stats ${p}`, value: `• Joués : ${s.played}\n• Victoires : ${s.wins}\n• Ratio : ${s.winrate}%\n• Marge moyenne : ${s.avgMargin}`, inline: false });
    }

    // Add synergy note
    const synergyNote = (() => {
      // simple heuristic: if team winrate > average of individuals by +10% => strong synergy
      const avgIndividual = team.reduce((acc, p) => acc + (individualStats[p].winrate || 0), 0) / team.length;
      if (winrateTogether >= avgIndividual + 10) return "Synergie forte — l'équipe performe mieux ensemble que séparément.";
      if (winrateTogether <= avgIndividual - 10) return "Synergie faible — l'équipe performe moins bien ensemble que séparément.";
      return "Synergie neutre — performance similaire ensemble et individuellement.";
    })();

    embed.addFields({ name: "Synergie", value: synergyNote, inline: false });

    // Add suggested partners
    if (suggestedPartners.length > 0) {
      const suggestionsText = suggestedPartners.map(s => `• ${s.candidate} — ${s.combinedPlayed} matchs ensemble, winrate ${s.duoWinrate}%`).join("\n");
      embed.addFields({ name: "Partenaires suggérés", value: suggestionsText, inline: false });
    } else {
      embed.addFields({ name: "Partenaires suggérés", value: "Aucune donnée suffisante pour suggestions", inline: false });
    }

    // Add season breakdown
    const seasonLines = Object.entries(seasonStats).map(([k, v]) => `Saison ${k} : ${v.played} matchs — ${v.wins}W / ${v.losses}L`);
    embed.addFields({ name: "Performance par saison", value: seasonLines.join("\n") || "Aucune donnée", inline: false });

    // Recommendations
    const recommendations = [];
    if (winrateTogether >= 65) recommendations.push("Continuez à jouer ensemble, stratégie actuelle efficace.");
    if (winrateTogether >= 50 && winrateTogether < 65) recommendations.push("Affiner la communication et les rotations pour gagner en constance.");
    if (winrateTogether < 50) recommendations.push("Travaillez les phases défensives et évitez les longues sessions sans pause.");
    if (avgMargin <= 1) recommendations.push("Matchs serrés — travailler la finition et les opportunités de but.");
    if (bestStreak >= 4) recommendations.push("Exploitez les runs positifs en planifiant des sessions courtes et ciblées.");

    embed.addFields({ name: "Recommandations", value: recommendations.join("\n") || "Aucun conseil spécifique", inline: false });

    // Reply with embed
    await interaction.reply({ embeds: [embed] });

    // If DM requested, send detailed report
    if (sendDm) {
      try {
        const detailed = [
          `Rapport détaillé pour ${team.join(" & ")}`,
          `Matchs ensemble : ${totalTogetherPlayed}`,
          `Victoire ensemble : ${winsTogether}`,
          `Défaites ensemble : ${lossesTogether}`,
          `Winrate ensemble : ${winrateTogether}%`,
          `Marge moyenne : ${avgMargin}`,
          "",
          "Stats individuelles :",
          ...team.map(p => `${p} — Joués: ${individualStats[p].played}, Victoires: ${individualStats[p].wins}, Ratio: ${individualStats[p].winrate}%, Marge: ${individualStats[p].avgMargin}`),
          "",
          "Partenaires suggérés :",
          ...(suggestedPartners.length ? suggestedPartners.map(s => `${s.candidate} — ${s.combinedPlayed} matchs, winrate ${s.duoWinrate}%`) : ["Aucune suggestion"]),
          "",
          "Performance par saison:",
          ...Object.entries(seasonStats).map(([k, v]) => `S${k} : ${v.played} matchs — ${v.wins}W / ${v.losses}L`),
          "",
          "Recommandations:",
          ...recommendations
        ].join("\n");

        await interaction.user.send(detailed);
      } catch (dmErr) {
        console.log("Impossible d'envoyer le DM :", dmErr);
        // ignore silently
      }
    }
  }
};
