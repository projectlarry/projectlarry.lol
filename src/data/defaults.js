import badPiggiesImage from '../assets/bad-piggies-inspired-ui.webp';

// Static portfolio content. Add each project's image in src/assets and update its image field.
export const defaultProjects = [
  { id: 'bad-piggies', title: 'Bad Piggies Inspired UI 2026', year: '2026', image: badPiggiesImage },
  { id: 'spooky-event', title: 'Spooky Event UI 2026', year: '2026' },
  { id: 'obsession', title: 'Obsession Inspired UI 2026', year: '2026' },
  { id: 'friend-invite', title: 'Friend Invite UI 2026', year: '2026' },
  { id: 'minecraft-upgrades', title: 'Minecraft Inspired Upgrades UI 2026', year: '2026' },
  { id: 'quest-board', title: 'Sci-Fi Quest Board UI 2026', year: '2026' },
  { id: 'troll-store', title: 'Troll + Store UI 2026', year: '2026' },
  { id: 'wooden-trade', title: 'Wooden Trade Requests UI 2026', year: '2026' },
  { id: 'match-results', title: 'Match Results UI 2026', year: '2026' },
  { id: 'stats', title: 'Stats UI 2026', year: '2026' },
  { id: 'stud-store', title: 'Stud Style Store UI 2026', year: '2026' },
  { id: 'paper-bounty', title: 'Stud Style Paper Brainrot Bounty UI 2026', year: '2026' },
  { id: 'season-pass', title: 'Season Pass UI 2026', year: '2026' },
];

export const defaultContent = {
  site_name: 'project larry.',
  site_title: 'project larry.',
  discord_icon: 'https://media.db.com/images/public/user_6a5492104b5c03d6709c742f/e6960ce0b_Discord-Symbol-White.png',
  site_icon: '',
  about: 'Roblox UI Designer.\n\nFor commissions and inquiries, reach out through Discord.',
  pricing_custom_min: 20,
  pricing_custom_max: 60,
  pricing_imported: 15,
  profile_image: 'https://media.db.com/images/public/user_6a5492104b5c03d6709c742f/0c1c00ac9_Logo.png',
  checkmark_image: 'https://media.db.com/images/public/user_6a5492104b5c03d6709c742f/513f87ff9_CheckMark.png',
  discord_username: 'asteriskui.',
  discord_link: 'https://discord.com/users/1442349417985216624',
  music_url: 'https://media.db.com/files/public/6a54f2d874d5a07a0d56ec2f/b5177115c_Danny2.mp3',
  music_volume: 2,
  payment_methods: [
    { name: 'CashApp', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/130d58b47_Vector.png' },
    { name: 'Robux', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/809216a90_icons8-robux-100.png' },
  ],
  terms: [
    { title: '1 - SCOPE OF WORK', body: 'All commissions include the agreed number of UI frames. Minor revisions are included. Major redesigns or changes to the original scope may require an additional fee.' },
    { title: '2 - PAYMENT', body: "I require 50% upfront to begin working, and the remaining 50% is due upon completion. If you decide to cancel before I finish, I will send you whatever UI I've already completed. No refunds will be issued." },
    { title: '3 - TURNAROUND', body: 'Estimated delivery time will be communicated before starting. Delays caused by incomplete briefs or lack of response may extend the timeline.' },
    { title: '4 - USAGE RIGHTS', body: 'Once full payment is received, you own the final frames and can use them however you like. I keep the right to show the work in my portfolio unless we agree otherwise.' },
    { title: '5 - COMMUNICATION', body: 'All communication and project coordination will be handled through Discord. Please provide clear references and specifications to ensure the best results.' },
  ],
};
