const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { fetchKeys, fetchLabels, pushBoth } = require('../utils/gist');
const { isSha256Hex } = require('../utils/crypto');
const { isAdmin } = require('../utils/permission');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('addkey')
    .setDescription('Tambah key baru ke Gist')
    .addStringOption(opt =>
      opt.setName('hash')
        .setDescription('Hash SHA-256 (64 karakter hex) dari key')
        .setRequired(true))
    .addStringOption(opt =>
      opt.setName('tier')
        .setDescription('Tier key')
        .setRequired(true)
        .addChoices(
          { name: 'free', value: 'free' },
          { name: 'vip', value: 'vip' }
        ))
    .addStringOption(opt =>
      opt.setName('label')
        .setDescription('Nama/label member (opsional)')
        .setRequired(false)),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({ content: '❌ Kamu tidak punya izin untuk command ini.', flags: MessageFlags.Ephemeral });
    }

    const hash  = interaction.options.getString('hash').trim().toLowerCase();
    const tier  = interaction.options.getString('tier');
    const label = interaction.options.getString('label')?.trim() || '';

    if (!isSha256Hex(hash)) {
      return interaction.reply({ content: '❌ Format hash tidak valid. Harus 64 karakter hex (hasil SHA-256).', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const currentKeys   = await fetchKeys();
      const currentLabels = await fetchLabels();

      if (currentKeys.some(k => k.hash === hash)) {
        return interaction.editReply('⚠️ Key dengan hash ini sudah ada di Gist.');
      }

      const newKeys = [...currentKeys, { hash, tier }];
      const newLabels = { ...currentLabels };
      if (label) newLabels[hash] = label;

      const sig = await pushBoth(newKeys, newLabels);

      const embed = new EmbedBuilder()
        .setColor(tier === 'vip' ? 0xf59e0b : 0x22c55e)
        .setTitle('✅ Key ditambahkan')
        .addFields(
          { name: 'Hash', value: `\`${hash.slice(0, 24)}…\`` },
          { name: 'Tier', value: tier.toUpperCase(), inline: true },
          { name: 'Label', value: label || '—', inline: true },
          { name: 'Total key sekarang', value: String(newKeys.length), inline: true },
          { name: 'Sig', value: `\`${sig.slice(0, 16)}…\`` }
        )
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply(`⚠️ Error: ${err.message}`);
    }
  }
};
