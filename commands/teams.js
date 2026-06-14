import { SlashCommandBuilder } from "discord.js";
import fs from "fs";

const TEAMS_FILE = "./data/teams.json";

function loadTeams() {
    if (!fs.existsSync(TEAMS_FILE)) return {};
    return JSON.parse(fs.readFileSync(TEAMS_FILE, "utf8"));
}

function saveTeams(data) {
    fs.writeFileSync(TEAMS_FILE, JSON.stringify(data, null, 2));
}

export const data = new SlashCommandBuilder()
    .setName("teams")
    .setDescription("Gestion des équipes")
    .addSubcommand(sub =>
        sub
            .setName("add")
            .setDescription("Créer une équipe simple")
            .addStringOption(opt =>
                opt.setName("nom")
                    .setDescription("Nom de l'équipe")
                    .setRequired(true)
            )
            .addUserOption(opt =>
                opt.setName("joueur1")
                    .setDescription("Premier joueur")
                    .setRequired(true)
            )
            .addUserOption(opt =>
                opt.setName("joueur2")
                    .setDescription("Deuxième joueur")
                    .setRequired(true)
            )
    )
    .addSubcommand(sub =>
        sub
            .setName("list")
            .setDescription("Afficher toutes les équipes")
    );

export async function execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const teams = loadTeams();

    // /teams add
    if (sub === "add") {
        const name = interaction.options.getString("nom");
        const j1 = interaction.options.getUser("joueur1");
        const j2 = interaction.options.getUser("joueur2");

        if (teams[name]) {
            return interaction.reply(`❌ L'équipe **${name}** existe déjà.`);
        }

        teams[name] = {
            name,
            players: [j1.id, j2.id]
        };

        saveTeams(teams);

        return interaction.reply(
            `Équipe **${name}** créée avec :\n- <@${j1.id}>\n- <@${j2.id}>`
        );
    }

    // /teams list
    if (sub === "list") {
        const list = Object.values(teams);

        if (list.length === 0) {
            return interaction.reply("❌ Aucune équipe enregistrée.");
        }

        const text = list
            .map(t => `**${t.name}** — <@${t.players[0]}> & <@${t.players[1]}>`)
            .join("\n");

        return interaction.reply(text);
    }
}
