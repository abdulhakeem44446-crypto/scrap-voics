
require("dotenv").config();

const fs = require("fs");
const {
  Client,
  GatewayIntentBits,
  Events,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const CONSENT_CHANNEL = "1586739587521323169";
const LOG_CHANNEL = "1586739778420867072";

const ADMIN_ROLES = [
  "1536801095861534846",
  "1571087542785282160",
  "1536801095861534845",
  "1536801095861534844"
];

const FILE = "./consents.json";

function loadData() {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return {};
  }
}

const consents = loadData();

function saveData() {
  fs.writeFileSync(FILE, JSON.stringify(consents, null, 2));
}

function isAdmin(member) {
  return ADMIN_ROLES.some(role => member.roles.cache.has(role));
}

client.once(Events.ClientReady, () => {
  console.log(`Ready: ${client.user.tag}`);
});

client.on(Events.MessageCreate, async message => {
  if (message.author.bot) return;
  if (message.channel.id !== CONSENT_CHANNEL) return;
  if (message.content !== "!موافقة") return;

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("consent_yes")
      .setLabel("موافق")
      .setStyle(ButtonStyle.Success),

    new ButtonBuilder()
      .setCustomId("consent_no")
      .setLabel("غير موافق")
      .setStyle(ButtonStyle.Danger),

    new ButtonBuilder()
      .setCustomId("request_change")
      .setLabel("طلب تغيير الموافقة")
      .setStyle(ButtonStyle.Secondary)
  );

  await message.channel.send({
    content:
      "**موافقة التسجيل**\nكل عضو يختار موافق أو غير موافق بنفسه. لا يبدأ التسجيل دون موافقة جميع المشاركين.",
    components: [row]
  });

  await message.delete().catch(() => {});
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isButton() || !interaction.guild) return;

  const userId = interaction.user.id;
  const member = await interaction.guild.members.fetch(userId);

  if (
  interaction.customId === "consent_yes" ||
  interaction.customId === "consent_no"
) {
  const status =
    interaction.customId === "consent_yes"
      ? "موافق"
      : "غير موافق";

  consents[userId] = status;
  saveData();

  const log = await client.channels.fetch(LOG_CHANNEL);
  if (log) {
    await log.send(`${interaction.user.tag}: ${status}`);
  }

  return interaction.reply({
    content: `تم تسجيل اختيارك: ${status}`,
    ephemeral: true
  });
}

  if (interaction.customId === "request_change") {
    if (consents[userId] !== "غير موافق") {
      return interaction.reply({
        content: "يمكنك طلب التغيير إذا كانت حالتك غير موافق.",
        ephemeral: true
      });
    }

    const log = await client.channels.fetch(LOG_CHANNEL);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`approve_${userId}`)
        .setLabel("قبول الطلب")
        .setStyle(ButtonStyle.Success),

      new ButtonBuilder()
        .setCustomId(`reject_${userId}`)
        .setLabel("رفض الطلب")
        .setStyle(ButtonStyle.Danger)
    );

    await log.send({
      content: `طلب تغيير الموافقة من ${interaction.user} إلى موافق.`,
      components: [row]
    });

    return interaction.reply({
      content: "تم إرسال طلبك للمسؤولين.",
      ephemeral: true
    });
  }

  if (interaction.customId.startsWith("approve_") ||
      interaction.customId.startsWith("reject_")) {

    if (!isAdmin(member)) {
      return interaction.reply({
        content: "ليس لديك صلاحية التعامل مع الطلب.",
        ephemeral: true
      });
    }

    const approved = interaction.customId.startsWith("approve_");
    const targetId = interaction.customId.split("_")[1];

    if (!consents[targetId] || consents[targetId] !== "غير موافق") {
      return interaction.reply({
        content: "هذا الطلب لم يعد صالحاً.",
        ephemeral: true
      });
    }

    if (approved) {
      consents[targetId] = "موافق";
      saveData();
    }

    await interaction.update({
      content: approved
        ? `تم قبول طلب تغيير الموافقة للعضو <@${targetId}>.`
        : `تم رفض طلب تغيير الموافقة للعضو <@${targetId}>.`,
      components: []
    });
  }
});

client.login(process.env.DISCORD_TOKEN);
