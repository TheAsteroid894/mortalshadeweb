export type LegalDocKey = 'rules' | 'terms' | 'privacy';

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface LegalDocument {
  title: string;
  updated: string;
  sections: LegalSection[];
}

export const DISCORD_INVITE_URL = 'https://invites.gg/mortalshade';

export const LEGAL_DOCUMENTS: Record<LegalDocKey, LegalDocument> = {
  rules: {
    title: 'Server Rules',
    updated: 'Effective November 2026',
    sections: [
      {
        heading: '01. Network-Wide Conduct',
        paragraphs: [
          'MortalShade is built around fair play and respectful competition across every realm. By connecting to play.mortalshade.fun, you agree to abide by the standards below.',
        ],
        bullets: [
          'Unfair modifications are strictly prohibited. Hacked clients, kill-aura, reach, velocity tweaks, x-ray texture packs, auto-clickers, and combat macros result in immediate enforcement.',
          'Respect players in public chat and direct messages. Harassment, hate speech, doxxing, threats, or deliberate spam will not be tolerated.',
          'Exploiting bugs, duplication glitches, or server crashes is forbidden. Report discovered issues to staff on Discord instead of abusing them.',
          'Impersonating staff members or evading an active mute or ban using alternate accounts leads to extended penalties.',
        ],
      },
      {
        heading: '02. Lifesteal Rules',
        bullets: [
          'Heart farming through alternate accounts or staged kills with friends to inflate heart counts is strictly prohibited.',
          'Combat logging to escape fights is handled automatically by the combat timer; attempting to bypass combat tags via glitches is punishable.',
          'Scamming and betrayal are part of open survival unless executed through bugs, impersonation, or real-world threats.',
        ],
      },
      {
        heading: '03. DualFactions Rules',
        bullets: [
          'Lag machines, intentional entity cramming, or oversized redstone clocks designed to degrade server tick rate during raids are forbidden.',
          'Keep base defenses and raiding cannons within posted server limits so faction warfare stays responsive for both sides.',
          'Faction insiding is discouraged and disputes involving griefed shared chests are moderated only when exploits or staff impersonation occur.',
        ],
      },
      {
        heading: '04. PvP Rules',
        bullets: [
          'All duels and arena queues must be fought with vanilla-legal clients. Performance mods such as Sodium, OptiFine, or standard HUD counters are allowed.',
          'Queue dodging repeatedly, boosting win streaks with alternate accounts, or stalling matches indefinitely outside combat bounds is not allowed.',
        ],
      },
      {
        heading: '05. Survival Rules',
        bullets: [
          'Respect claimed land and surrounding builds. Deliberately surrounding another player’s protected claim with destructive structures or traps to lock them out is prohibited.',
          'Keep automated farms compact and toggleable so chunk performance remains smooth for everyone on the realm.',
        ],
      },
      {
        heading: '06. Moderation & Appeals',
        paragraphs: [
          'If you believe a punishment was issued in error, open an appeal ticket in our official Discord community. Please provide your Minecraft username and any relevant context calmly and honestly.',
        ],
      },
    ],
  },

  terms: {
    title: 'Terms of Service',
    updated: 'Effective November 2026',
    sections: [
      {
        heading: '01. Acceptance of Terms',
        paragraphs: [
          'By accessing the MortalShade website or connecting to the MortalShade Minecraft network at play.mortalshade.fun, you agree to these Terms of Service and our published Server Rules.',
        ],
      },
      {
        heading: '02. Eligibility & Account Responsibility',
        paragraphs: [
          'You are responsible for all activity carried out under your Minecraft Java or Bedrock account while connected to MortalShade. Keep your Mojang or Microsoft account credentials secure.',
          'MortalShade is a community-run Minecraft server and is not affiliated with, endorsed by, or associated with Mojang AB or Microsoft Corporation.',
        ],
      },
      {
        heading: '03. Fair Play & Access',
        paragraphs: [
          'MortalShade operates strictly as a community gameplay network with no paid gameplay advantages. Access to Lifesteal, DualFactions, PvP, and Survival is provided on an as-is basis.',
          'Staff reserve the right to restrict, mute, suspend, or remove any account that violates Server Rules, disrupts network stability, or harms the community.',
        ],
      },
      {
        heading: '04. Service Availability & World Resets',
        paragraphs: [
          'While we aim for consistent uptime and low-latency performance, maintenance windows, updates, and seasonal realm resets may occur. Advance notice for planned resets or major updates is shared in our Discord server.',
        ],
      },
      {
        heading: '05. Changes & Contact',
        paragraphs: [
          'We may revise these Terms periodically as the server evolves. Continued connection to MortalShade constitutes acceptance of updated terms. For questions or appeals, reach the administration team via Discord.',
        ],
      },
    ],
  },

  privacy: {
    title: 'Privacy Policy',
    updated: 'Effective November 2026',
    sections: [
      {
        heading: '01. Website Browser Storage',
        paragraphs: [
          'When you use the optional Player Check-In bar on this website, your entered Minecraft username and edition preference (Java or Bedrock) are stored solely inside your own browser’s localStorage under the key mortalshade_ign.',
          'We do not send this check-in input to any MortalShade backend database or advertising tracker. You can change or clear it anytime using the Switch button or your browser settings.',
        ],
      },
      {
        heading: '02. Third-Party Public Lookups',
        bullets: [
          'Live Server Status: Your browser requests public server status data (online state and player count) from api.mcsrvstat.us for play.mortalshade.fun.',
          'Minecraft Skin Avatars: When checked in, your browser loads your public Minecraft face avatar from mc-heads.net using the username you entered.',
        ],
      },
      {
        heading: '03. Game Server Connection Data',
        paragraphs: [
          'When you connect to play.mortalshade.fun in Minecraft, standard server software logs your Minecraft username, UUID, connection timestamp, gameplay telemetry, and IP address strictly for server operation, anti-cheat protection, and ban enforcement.',
          'We never sell, rent, or trade player data to third parties.',
        ],
      },
      {
        heading: '04. Discord & Data Requests',
        paragraphs: [
          'Messages and support tickets submitted inside our Discord community are governed by Discord’s Privacy Policy. To ask a privacy question or request deletion of appeal logs, contact staff in the MortalShade Discord.',
        ],
      },
    ],
  },
};
