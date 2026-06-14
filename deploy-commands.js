import { REST, Routes } from "discord.js";
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import dotenv from "dotenv";
dotenv.config();

const commands = [];

async function load(folder) {
    const files = fs.readdirSync(folder);

    for (const file of files) {
        const full = path.join(folder, file);

        if (fs.lstatSync(full).isDirectory()) {
            await load(full);
        } else if (file.endsWith(".js")) {

            const fileUrl = pathToFileURL(full).href;
            const cmd = (await import(fileUrl)).default;

            // 🔥 Ignore automatiquement les fichiers qui ne sont pas des commandes
            if (!cmd?.data) {
                console.log(`⏭️ Ignoré : ${file}`);
                continue;
            }

            commands.push(cmd.data.toJSON());
            console.log(`✔️ Commande chargée : ${cmd.data.name}`);
        }
    }
}

async function deploy() {
    await load("./commands");

    const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

    console.log("🚀 Déploiement des commandes...");

    await rest.put(
        Routes.applicationGuildCommands(
            process.env.CLIENT_ID,
            process.env.GUILD_ID
        ),
        { body: commands }
    );

    console.log("✅ Commandes déployées !");
}

deploy();
