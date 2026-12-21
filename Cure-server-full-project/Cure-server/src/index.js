require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  PermissionsBitField,
  ChannelType,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  SlashCommandBuilder,
  REST,
  Routes,
  Events,
} = require("discord.js");

const config = {
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.CLIENT_ID,
  guildId: process.env.GUILD_ID,
  bannerUrl: process.env.BANNER_URL || "",
  panelChannelId: process.env.PANEL_CHANNEL_ID || "",
  accountsUrl: process.env.ACCOUNTS_URL || "",
  memberRoleId: process.env.MEMBER_ROLE_ID || "",
  ticketCategoryId: process.env.TICKET_CATEGORY_ID || "",
  staffRoleId: process.env.STAFF_ROLE_ID || "",
  ticketPrefix: (process.env.TICKET_PREFIX || "ticket").toLowerCase(),
};

if (!config.token || !config.clientId || !config.guildId) {
  console.error("Missing required .env values: DISCORD_TOKEN, CLIENT_ID, GUILD_ID");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

const commands = [
  new SlashCommandBuilder()
    .setName("panel")
    .setDescription("إرسال لوحة Cure server"),
  new SlashCommandBuilder()
    .setName("setup")
    .setDescription("عرض معلومات إعداد البوت"),
  new SlashCommandBuilder()
    .setName("close")
    .setDescription("إغلاق التذكرة الحالية"),
].map((command) => command.toJSON());

async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(config.token);
  await rest.put(
    Routes.applicationGuildCommands(config.clientId, config.guildId),
    { body: commands }
  );
  console.log("تم تسجيل أوامر السلاش.");
}

function buildPanel() {
  const menu = new StringSelectMenuBuilder()
    .setCustomId("cure:menu")
    .setPlaceholder("اختر القسم الذي تريد الاطلاع عليه")
    .addOptions(
      { label: "عن السيرفر", description: "نبذة عن مجتمع Cure server", value: "about", emoji: "🏠" },
      { label: "القوانين", description: "قوانين وإرشادات المجتمع", value: "rules", emoji: "📜" },
      { label: "الدعم الفني", description: "كيفية التواصل مع الإدارة", value: "support", emoji: "🛠️" },
      { label: "الحسابات والروابط", description: "روابط حسابات المجتمع", value: "accounts", emoji: "🔗" }
    );

  const menuRow = new ActionRowBuilder().addComponents(menu);
  const ticketButton = new ButtonBuilder()
    .setCustomId("cure:ticket")
    .setLabel("فتح تذكرة")
    .setEmoji("🎫")
    .setStyle(ButtonStyle.Success);
  const roleButton = new ButtonBuilder()
    .setCustomId("cure:role")
    .setLabel("استلام رتبة العضو")
    .setEmoji("👤")
    .setStyle(ButtonStyle.Secondary);
  const actionRow = new ActionRowBuilder().addComponents(ticketButton, roleButton);

  const container = new ContainerBuilder()
    .setAccentColor(0x8A4FFF)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        "# 🏠 Cure server\nمرحباً بك في مجتمع **Cure server**!\nيسعدنا وجودك معنا. استخدم القائمة والأزرار داخل اللوحة للوصول إلى خدمات السيرفر."
      )
    );

  if (config.bannerUrl) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(
        new MediaGalleryItemBuilder()
          .setURL(config.bannerUrl)
          .setDescription("Cure server banner")
      )
    );
  }

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        "### 🎫 الدعم الفني\nافتح تذكرة للتواصل مع فريق الإدارة.\n\n### 📜 قوانين المجتمع\nاطّلع على إرشادات المجتمع والتزم باحترام جميع الأعضاء."
      )
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addActionRowComponents(menuRow)
    .addActionRowComponents(actionRow);

  if (config.accountsUrl) {
    const linkButton = new ButtonBuilder()
      .setLabel("Cure Accounts")
      .setEmoji("🔗")
      .setStyle(ButtonStyle.Link)
      .setURL(config.accountsUrl);
    container.addActionRowComponents(new ActionRowBuilder().addComponents(linkButton));
  }

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(false).setSpacing(SeparatorSpacingSize.Small)
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent("-# Cure server • Community panel")
    );

  return { components: [container], flags: MessageFlags.IsComponentsV2 };
}


function hasPanelComponent(components = []) {
  return components.some((component) =>
    component.customId === "cure:menu" ||
    component.custom_id === "cure:menu" ||
    hasPanelComponent(component.components || [])
  );
}

async function upsertPanel(channel) {
  const messages = await channel.messages.fetch({ limit: 100 });
  const existing = messages.find((message) =>
    message.author.id === client.user.id &&
    message.flags.has(MessageFlags.IsComponentsV2) &&
    hasPanelComponent(message.components)
  );

  if (existing) {
    await existing.edit(buildPanel());
    console.log(`تم تحديث لوحة Cure server الثابتة في #${channel.name}.`);
    return existing;
  }

  const created = await channel.send(buildPanel());
  console.log(`تم إنشاء لوحة Cure server الثابتة في #${channel.name}.`);
  return created;
}

async function createTicket(interaction) {
  const guild = interaction.guild;
  const existing = guild.channels.cache.find(
    (channel) =>
      channel.type === ChannelType.GuildText &&
      channel.topic === `cure-ticket-owner:${interaction.user.id}`
  );

  if (existing) {
    return interaction.reply({
      content: `لديك تذكرة مفتوحة بالفعل: ${existing}`,
      ephemeral: true,
    });
  }

  const permissionOverwrites = [
    {
      id: guild.roles.everyone.id,
      deny: [PermissionsBitField.Flags.ViewChannel],
    },
    {
      id: interaction.user.id,
      allow: [
        PermissionsBitField.Flags.ViewChannel,
        PermissionsBitField.Flags.SendMessages,
        PermissionsBitField.Flags.ReadMessageHistory,
        PermissionsBitField.Flags.AttachFiles,
      ],
    },
    {
      id: client.user.id,
      allow: [
        PermissionsBitField.Flags.ViewChannel,
        PermissionsBitField.Flags.SendMessages,
        PermissionsBitField.Flags.ManageChannels,
        PermissionsBitField.Flags.ReadMessageHistory,
      ],
    },
  ];

  if (config.staffRoleId && guild.roles.cache.has(config.staffRoleId)) {
    permissionOverwrites.push({
      id: config.staffRoleId,
      allow: [
        PermissionsBitField.Flags.ViewChannel,
        PermissionsBitField.Flags.SendMessages,
        PermissionsBitField.Flags.ReadMessageHistory,
      ],
    });
  }

  const channel = await guild.channels.create({
    name: `${config.ticketPrefix}-${interaction.user.username}`
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "")
      .slice(0, 90),
    type: ChannelType.GuildText,
    topic: `cure-ticket-owner:${interaction.user.id}`,
    parent: config.ticketCategoryId || undefined,
    permissionOverwrites,
    reason: `Support ticket opened by ${interaction.user.tag}`,
  });

  const closeButton = new ButtonBuilder()
    .setCustomId("cure:close")
    .setLabel("إغلاق التذكرة")
    .setEmoji("🔒")
    .setStyle(ButtonStyle.Danger);

  const row = new ActionRowBuilder().addComponents(closeButton);

  const ticketContainer = new ContainerBuilder()
    .setAccentColor(0x8A4FFF)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `# 🎫 تذكرة دعم جديدة\nأهلاً ${interaction.user}!\nاكتب تفاصيل طلبك هنا وسيساعدك فريق الإدارة قريباً.${config.staffRoleId ? `\\n\\n<@&${config.staffRoleId}>` : ""}`
      )
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addActionRowComponents(row)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent("-# Cure server support")
    );

  await channel.send({
    components: [ticketContainer],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { roles: config.staffRoleId ? [config.staffRoleId] : [] },
  });

  return interaction.reply({
    content: `تم إنشاء تذكرتك: ${channel}`,
    ephemeral: true,
  });
}

async function closeTicket(interaction) {
  const channel = interaction.channel;
  if (!channel || channel.type !== ChannelType.GuildText ||
      !channel.topic?.startsWith("cure-ticket-owner:")) {
    return interaction.reply({
      content: "هذا الزر يعمل داخل تذاكر الدعم فقط.",
      ephemeral: true,
    });
  }

  const ownerId = channel.topic.slice("cure-ticket-owner:".length);
  const isOwner = interaction.user.id === ownerId;
  const isStaff = interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageChannels) ||
    (config.staffRoleId && interaction.member.roles?.cache?.has(config.staffRoleId));

  if (!isOwner && !isStaff) {
    return interaction.reply({
      content: "لا تملك صلاحية إغلاق هذه التذكرة.",
      ephemeral: true,
    });
  }

  await interaction.reply({ content: "سيتم إغلاق التذكرة خلال ثانيتين." });
  setTimeout(() => {
    channel.delete("Cure server ticket closed").catch(console.error);
  }, 2000);
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Cure server is online as ${readyClient.user.tag}`);
  try {
    await registerCommands();
  } catch (error) {
    console.error("فشل تسجيل أوامر السلاش:", error);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === "panel") {
        if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageGuild)) {
          return interaction.reply({
            content: "تحتاج صلاحية إدارة السيرفر لاستخدام هذا الأمر.",
            ephemeral: true,
          });
        }
        const panelMessage = await upsertPanel(interaction.channel);
        return interaction.reply({
          content: `تم تحديث اللوحة الثابتة: ${panelMessage.url}`,
          ephemeral: true,
        });
      }

      if (interaction.commandName === "setup") {
        return interaction.reply({
          content: [
            "**إعداد Cure server**",
            `صورة البانر: ${config.bannerUrl ? "مضبوطة" : "غير مضبوطة"}`,
            `رابط الحسابات: ${config.accountsUrl ? "مضبوط" : "غير مضبوط"}`,
            `رتبة العضو: ${config.memberRoleId ? "مضبوطة" : "غير مضبوطة"}`,
            `رتبة الدعم: ${config.staffRoleId ? "مضبوطة" : "غير مضبوطة"}`,
            "تأكد من ضبط القيم الاختيارية في متغيرات البيئة على الاستضافة.",
          ].join("\n"),
          ephemeral: true,
        });
      }

      if (interaction.commandName === "close") {
        return closeTicket(interaction);
      }
    }

    if (interaction.isStringSelectMenu() && interaction.customId === "cure:menu") {
      const content = {
        about: "🏠 **عن Cure server**\nأهلاً بك في مجتمعنا! أضف هنا نبذة السيرفر وأهدافه.",
        rules: "📜 **قوانين المجتمع**\n1. احترام جميع الأعضاء.\n2. يمنع السبام والإزعاج.\n3. يمنع نشر المحتوى المخالف.\n4. اتبع تعليمات فريق الإدارة.",
        support: "🛠️ **الدعم الفني**\nاضغط زر «فتح تذكرة» من اللوحة للتواصل مع فريق الإدارة.",
        accounts: config.accountsUrl
          ? `🔗 **روابط الحسابات**\n${config.accountsUrl}`
          : "لم يتم إعداد رابط الحسابات بعد.",
      }[interaction.values[0]];

      return interaction.reply({ content, ephemeral: true });
    }

    if (interaction.isButton()) {
      if (interaction.customId === "cure:ticket") {
        return createTicket(interaction);
      }

      if (interaction.customId === "cure:close") {
        return closeTicket(interaction);
      }

      if (interaction.customId === "cure:role") {
        if (!config.memberRoleId) {
          return interaction.reply({
            content: "لم يتم إعداد رتبة العضو بعد. أضف MEMBER_ROLE_ID في إعدادات الاستضافة.",
            ephemeral: true,
          });
        }

        const role = interaction.guild.roles.cache.get(config.memberRoleId);
        if (!role) {
          return interaction.reply({
            content: "لم أجد الرتبة المحددة. تحقق من MEMBER_ROLE_ID.",
            ephemeral: true,
          });
        }

        const member = await interaction.guild.members.fetch(interaction.user.id);
        if (member.roles.cache.has(role.id)) {
          return interaction.reply({
            content: "لديك هذه الرتبة بالفعل.",
            ephemeral: true,
          });
        }

        await member.roles.add(role, "Cure server self-service role button");
        return interaction.reply({
          content: `تم منحك رتبة ${role}.`,
          ephemeral: true,
        });
      }
    }
  } catch (error) {
    console.error("Interaction error:", error);
    const payload = { content: "حدث خطأ أثناء تنفيذ الطلب. تحقق من إعدادات البوت وصلاحياته.", ephemeral: true };
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(payload).catch(() => {});
    } else {
      await interaction.reply(payload).catch(() => {});
    }
  }
});

client.login(config.token);
