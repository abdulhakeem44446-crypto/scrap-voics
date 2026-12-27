require("dotenv").config();
const {
  Client,
  GatewayIntentBits,
  Events
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

client.once(Events.ClientReady, () => {
  console.log(`Ready: ${client.user.tag}`);
});

client.login(process.env.DISCORD_TOKEN);
