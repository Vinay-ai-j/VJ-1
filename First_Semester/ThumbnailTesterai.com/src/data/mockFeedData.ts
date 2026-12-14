export interface VideoItem {
  id: string;
  title: string;
  channelName: string;
  channelAvatar: string;
  isVerified?: boolean;
  views: string;
  uploadedAt: string;
  duration: string;
  thumbnail: string;
  aspect?: string;
  isUser?: boolean;
  badge?: string;
}

export interface ShortsItem {
  id: string;
  title: string;
  views: string;
  thumbnail: string;
}

export interface NichePreset {
  id: string;
  name: string;
  icon: string;
  videos: VideoItem[];
  shorts: ShortsItem[];
}

export const SAMPLE_USER_THUMBNAILS = [
  {
    id: 'A',
    label: 'Variation A (Primary)',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1280&auto=format&fit=crop&q=80',
    title: 'I Built an AI in 24 Hours That Replaced My Job',
    tag: 'Bold Cyan / High Contrast',
    accentColor: '#00dfd8'
  },
  {
    id: 'B',
    label: 'Variation B (Face + Reaction)',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1280&auto=format&fit=crop&q=80',
    title: 'DON\'T Use AI Until You Watch This!',
    tag: 'Emotional Face / Red Badge',
    accentColor: '#ff0080'
  },
  {
    id: 'C',
    label: 'Variation C (Curiosity Question)',
    url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1280&auto=format&fit=crop&q=80',
    title: 'The AI Revolution Nobody Is Talking About...',
    tag: 'Dark Retro Minimalist',
    accentColor: '#7928ca'
  },
  {
    id: 'D',
    label: 'Variation D (Split Screen Comparison)',
    url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1280&auto=format&fit=crop&q=80',
    title: 'Human Coder vs $0 AI Agent: Who Wins?',
    tag: 'Comparison Grid / Yellow Accent',
    accentColor: '#f9cb28'
  }
];

export const NICHE_PRESETS: Record<string, NichePreset> = {
  tech: {
    id: 'tech',
    name: 'Tech & AI',
    icon: '⚡',
    videos: [
      {
        id: 'tech-1',
        title: 'The Truth About Apple Vision Pro (6 Months Later)',
        channelName: 'Marques Brownlee',
        channelAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '3.8M views',
        uploadedAt: '2 days ago',
        duration: '18:42',
        thumbnail: 'https://images.unsplash.com/photo-1593508512255-86ab42a8e620?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tech-2',
        title: 'Why 99% of Devs Are Wrong About Modern CSS',
        channelName: 'Fireship',
        channelAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '1.1M views',
        uploadedAt: '18 hours ago',
        duration: '4:21',
        thumbnail: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tech-3',
        title: 'I Tested the World\'s Most Powerful Smartphone Camera',
        channelName: 'Mrwhosetheboss',
        channelAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '4.5M views',
        uploadedAt: '3 days ago',
        duration: '22:15',
        thumbnail: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tech-4',
        title: 'Anthropic Claude 3.7: Everything Just Changed Forever',
        channelName: 'Two Minute Papers',
        channelAvatar: 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '740K views',
        uploadedAt: '1 day ago',
        duration: '09:50',
        thumbnail: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tech-5',
        title: 'Building a $10,000 Custom Cyberpunk Workstation',
        channelName: 'Linus Tech Tips',
        channelAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '2.1M views',
        uploadedAt: '4 days ago',
        duration: '26:08',
        thumbnail: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tech-6',
        title: 'OpenAI o3 Model Leaked: AGI Benchmark Results',
        channelName: 'Matthew Berman',
        channelAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '512K views',
        uploadedAt: '6 hours ago',
        duration: '15:10',
        thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tech-7',
        title: 'This New GPU Runs 70B LLMs at 120 Tokens/Sec Locally',
        channelName: 'Dave2D',
        channelAvatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '890K views',
        uploadedAt: '5 days ago',
        duration: '11:34',
        thumbnail: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tech-8',
        title: 'Why Silicon Valley is Terrified of Open Source AI',
        channelName: 'The Verge',
        channelAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '1.4M views',
        uploadedAt: '1 week ago',
        duration: '19:15',
        thumbnail: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tech-9',
        title: 'Quantum Computers in 2026: What Nobody Told You',
        channelName: 'Veritasium',
        channelAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '5.6M views',
        uploadedAt: '2 weeks ago',
        duration: '27:40',
        thumbnail: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tech-10',
        title: 'I Replaced My Entire Workflow with Autonomous AI Agents',
        channelName: 'NetworkChuck',
        channelAvatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '1.8M views',
        uploadedAt: '3 days ago',
        duration: '21:05',
        thumbnail: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tech-11',
        title: 'M4 Max MacBook Pro: The Laptop That Broke Physics',
        channelName: 'Snazzy Labs',
        channelAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '620K views',
        uploadedAt: '6 days ago',
        duration: '16:50',
        thumbnail: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tech-12',
        title: 'The End of Software Engineering as We Know It',
        channelName: 'Lex Clips',
        channelAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '2.9M views',
        uploadedAt: '4 days ago',
        duration: '14:22',
        thumbnail: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&auto=format&fit=crop&q=80'
      }
    ],
    shorts: [
      {
        id: 'ts-1',
        title: 'Hidden iPhone Feature You Didn\'t Know 🤫',
        views: '4.2M views',
        thumbnail: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'ts-2',
        title: 'How AI creates 3D worlds in real-time!',
        views: '1.9M views',
        thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'ts-3',
        title: 'Google\'s Quantum Computer explained in 30s',
        views: '8.4M views',
        thumbnail: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'ts-4',
        title: 'Terminal trick that saves 10 hours a week 💻',
        views: '930K views',
        thumbnail: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'ts-5',
        title: 'Next-Gen Cyberpunk display in real life ⚡',
        views: '3.1M views',
        thumbnail: 'https://images.unsplash.com/photo-1593508512255-86ab42a8e620?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'ts-6',
        title: 'Why you should never charge your phone to 100%',
        views: '12M views',
        thumbnail: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop&q=80'
      }
    ]
  },
  gaming: {
    id: 'gaming',
    name: 'Gaming & Minecraft',
    icon: '🎮',
    videos: [
      {
        id: 'game-1',
        title: 'I Survived 100 Days in Hardcore Minecraft (1.21 Update)',
        channelName: 'Luke TheNotable',
        channelAvatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '6.4M views',
        uploadedAt: '5 days ago',
        duration: '48:19',
        thumbnail: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'game-2',
        title: 'Grand Theft Auto 6: Official Gameplay Breakdown & Secrets',
        channelName: 'IGN',
        channelAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '8.9M views',
        uploadedAt: '1 week ago',
        duration: '14:32',
        thumbnail: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'game-3',
        title: 'We Trapped 100 Streamers in an Impossible Maze',
        channelName: 'MrBeast Gaming',
        channelAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '19M views',
        uploadedAt: '3 weeks ago',
        duration: '21:04',
        thumbnail: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'game-4',
        title: 'The Most INSANE Speedrun in History',
        channelName: 'Karl Jobst',
        channelAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '1.7M views',
        uploadedAt: '4 days ago',
        duration: '31:18',
        thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'game-5',
        title: 'I Built a Working Computer Inside Minecraft Redstone',
        channelName: 'MattBatWings',
        channelAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '3.2M views',
        uploadedAt: '2 weeks ago',
        duration: '16:45',
        thumbnail: 'https://images.unsplash.com/photo-1579373903781-fd5c0c30c4cd?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'game-6',
        title: 'Elden Ring DLC: Finding the Secret Boss Everyone Missed',
        channelName: 'VaatiVidya',
        channelAvatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '2.8M views',
        uploadedAt: '1 day ago',
        duration: '28:50',
        thumbnail: 'https://images.unsplash.com/photo-1563089145-599997674d42?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'game-7',
        title: 'Minecraft But You Only Have 1 Heart (Nightmare Mode)',
        channelName: 'Dream',
        channelAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '11M views',
        uploadedAt: '1 week ago',
        duration: '34:10',
        thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'game-8',
        title: 'Ranking Every GTA Game From Worst to Best',
        channelName: 'Gameranx',
        channelAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '1.9M views',
        uploadedAt: '3 days ago',
        duration: '25:12',
        thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=80'
      }
    ],
    shorts: [
      {
        id: 'gs-1',
        title: 'Minecraft clutch that broke the server 🤯',
        views: '14M views',
        thumbnail: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'gs-2',
        title: 'When you find diamonds at Y:-58...',
        views: '5.1M views',
        thumbnail: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'gs-3',
        title: 'Pro gamer vs Total Noob in Valorant',
        views: '9.8M views',
        thumbnail: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'gs-4',
        title: 'Secret Roblox Easter egg in 2026',
        views: '3.4M views',
        thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600&auto=format&fit=crop&q=80'
      }
    ]
  },
  finance: {
    id: 'finance',
    name: 'Finance & Business',
    icon: '📈',
    videos: [
      {
        id: 'fin-1',
        title: 'How I Built 7 Income Streams at 27 (That Make $80K/Mo)',
        channelName: 'Ali Abdaal',
        channelAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '2.4M views',
        uploadedAt: '4 days ago',
        duration: '21:12',
        thumbnail: 'https://images.unsplash.com/photo-1579532537598-459ecdaf39cc?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'fin-2',
        title: 'The Real Estate Bubble Just Cracked. What to Do NOW.',
        channelName: 'Graham Stephan',
        channelAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '980K views',
        uploadedAt: '1 day ago',
        duration: '16:04',
        thumbnail: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'fin-3',
        title: 'Alex Hormozi: How to Sell to ANYONE (Psychological Framework)',
        channelName: 'Acquisition.com',
        channelAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '1.6M views',
        uploadedAt: '1 week ago',
        duration: '42:50',
        thumbnail: 'https://images.unsplash.com/photo-1553729459-efe14ef6055d?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'fin-4',
        title: 'Why the Next Recession Will Be Completely Different',
        channelName: 'Bloomberg Originals',
        channelAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '1.2M views',
        uploadedAt: '3 days ago',
        duration: '18:40',
        thumbnail: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'fin-5',
        title: 'I Tried 5 Side Hustles for 30 Days (Ranked Worst to Best)',
        channelName: 'Brett Malinowski',
        channelAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '840K views',
        uploadedAt: '5 days ago',
        duration: '15:22',
        thumbnail: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'fin-6',
        title: 'The Shocking Truth About 0% Interest Credit Cards',
        channelName: 'Caleb Hammer',
        channelAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '1.9M views',
        uploadedAt: '2 days ago',
        duration: '52:10',
        thumbnail: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&auto=format&fit=crop&q=80'
      }
    ],
    shorts: [
      {
        id: 'fs-1',
        title: 'The 50/30/20 budget rule simplified 💰',
        views: '6.7M views',
        thumbnail: 'https://images.unsplash.com/photo-1579532537598-459ecdaf39cc?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'fs-2',
        title: 'How billionaires legally pay 0% in tax',
        views: '12M views',
        thumbnail: 'https://images.unsplash.com/photo-1553729459-efe14ef6055d?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'fs-3',
        title: 'Index funds vs Individual stocks explained',
        views: '3.1M views',
        thumbnail: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'fs-4',
        title: 'Don\'t buy a car before checking this stat!',
        views: '4.8M views',
        thumbnail: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=600&auto=format&fit=crop&q=80'
      }
    ]
  },
  mystery: {
    id: 'mystery',
    name: 'Documentaries & Mystery',
    icon: '🕵️',
    videos: [
      {
        id: 'mys-1',
        title: 'The Billionaire Who Disappeared into Thin Air',
        channelName: 'MagnatesMedia',
        channelAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '4.1M views',
        uploadedAt: '6 days ago',
        duration: '38:15',
        thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'mys-2',
        title: 'How China Controls the World\'s Most Critical Resource',
        channelName: 'Johnny Harris',
        channelAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '3.6M views',
        uploadedAt: '1 week ago',
        duration: '29:40',
        thumbnail: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'mys-3',
        title: 'The Dark Secret Behind Singapore\'s Artificial Islands',
        channelName: 'Fern',
        channelAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '2.2M views',
        uploadedAt: '3 days ago',
        duration: '24:19',
        thumbnail: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'mys-4',
        title: 'Cicada 3301: The Internet\'s Greatest Unsolved Mystery',
        channelName: 'LEMMiNO',
        channelAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '9.4M views',
        uploadedAt: '1 month ago',
        duration: '35:28',
        thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'mys-5',
        title: 'The Downfall of the Fake Guru Empire',
        channelName: 'SunnyV2',
        channelAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '5.3M views',
        uploadedAt: '4 days ago',
        duration: '19:44',
        thumbnail: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'mys-6',
        title: 'Why Nobody Can Find MH370 in 2026',
        channelName: 'Wendover Productions',
        channelAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '3.1M views',
        uploadedAt: '2 weeks ago',
        duration: '26:50',
        thumbnail: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&auto=format&fit=crop&q=80'
      }
    ],
    shorts: [
      {
        id: 'ms-1',
        title: 'The island where no humans are allowed 🛑',
        views: '11M views',
        thumbnail: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'ms-2',
        title: 'He stole $500,000 using only a pen!',
        views: '8.3M views',
        thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'ms-3',
        title: 'The creepy secret hidden in the Mona Lisa',
        views: '15M views',
        thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'ms-4',
        title: 'Submarine mystery decoded 50 years later',
        views: '4.7M views',
        thumbnail: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=600&auto=format&fit=crop&q=80'
      }
    ]
  },
  podcasts: {
    id: 'podcasts',
    name: 'Podcasts & Talks',
    icon: '🎙️',
    videos: [
      {
        id: 'pod-1',
        title: 'Joe Rogan Experience #2240 - Lex Fridman on Future of Humanity',
        channelName: 'PowerfulJRE',
        channelAvatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '5.2M views',
        uploadedAt: '2 days ago',
        duration: '3:12:45',
        thumbnail: 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'pod-2',
        title: 'Neuroscientist: The #1 Protocol to Fix Your Brain & Focus',
        channelName: 'Andrew Huberman',
        channelAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '2.8M views',
        uploadedAt: '4 days ago',
        duration: '2:18:10',
        thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'pod-3',
        title: 'Steven Bartlett: "I Lost $100M Before I Learned This Lesson"',
        channelName: 'The Diary Of A CEO',
        channelAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '1.9M views',
        uploadedAt: '1 day ago',
        duration: '1:45:30',
        thumbnail: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'pod-4',
        title: 'Chris Williamson: 21 Life Lessons Most Men Learn Too Late',
        channelName: 'Chris Williamson',
        channelAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '1.4M views',
        uploadedAt: '3 days ago',
        duration: '1:12:05',
        thumbnail: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'pod-5',
        title: 'Sam Altman on OpenAI Stargate and the Next 5 Years',
        channelName: 'Lex Fridman',
        channelAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '3.3M views',
        uploadedAt: '1 week ago',
        duration: '2:40:15',
        thumbnail: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'pod-6',
        title: 'Theo Von Laughs for 20 Minutes Straight at Ancient Aliens',
        channelName: 'This Past Weekend',
        channelAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '2.1M views',
        uploadedAt: '5 days ago',
        duration: '1:54:20',
        thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80'
      }
    ],
    shorts: [
      {
        id: 'ps-1',
        title: 'Huberman explains why morning sunlight is non-negotiable ☀️',
        views: '9.2M views',
        thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'ps-2',
        title: 'The hardest question Joe Rogan ever asked',
        views: '16M views',
        thumbnail: 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'ps-3',
        title: 'Psychologist exposes the "Nice Guy" syndrome',
        views: '5.8M views',
        thumbnail: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'ps-4',
        title: 'Why you should never check your phone in the first hour',
        views: '7.1M views',
        thumbnail: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=600&auto=format&fit=crop&q=80'
      }
    ]
  },
  trending: {
    id: 'trending',
    name: 'General & Trending',
    icon: '🔥',
    videos: [
      {
        id: 'tr-1',
        title: '$1 vs $1,000,000 Hotel Room!',
        channelName: 'MrBeast',
        channelAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '92M views',
        uploadedAt: '2 weeks ago',
        duration: '16:20',
        thumbnail: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tr-2',
        title: 'World\'s Largest Devil\'s Toothpaste Explosion (World Record)',
        channelName: 'Mark Rober',
        channelAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '41M views',
        uploadedAt: '3 weeks ago',
        duration: '24:15',
        thumbnail: 'https://images.unsplash.com/photo-1507499739999-097706ad8914?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tr-3',
        title: 'I Crossed America on a $50 Child\'s Bicycle',
        channelName: 'Ryan Trahan',
        channelAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '12M views',
        uploadedAt: '5 days ago',
        duration: '32:00',
        thumbnail: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tr-4',
        title: 'The Simplest Math Problem No One Can Solve',
        channelName: 'Veritasium',
        channelAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '28M views',
        uploadedAt: '1 month ago',
        duration: '22:04',
        thumbnail: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tr-5',
        title: 'Sidemen Hide and Seek in an Abandoned Airport',
        channelName: 'Sidemen',
        channelAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '8.7M views',
        uploadedAt: '6 days ago',
        duration: '45:12',
        thumbnail: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tr-6',
        title: 'World\'s Craziest Ping Pong Trick Shots 4',
        channelName: 'Dude Perfect',
        channelAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '15M views',
        uploadedAt: '2 weeks ago',
        duration: '11:48',
        thumbnail: 'https://images.unsplash.com/photo-1534158914592-062992fbe900?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tr-7',
        title: 'What Happens If You Swallow a Needle? (3D Animation)',
        channelName: 'Zack D. Films',
        channelAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '34M views',
        uploadedAt: '1 week ago',
        duration: '01:00',
        thumbnail: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80'
      },
      {
        id: 'tr-8',
        title: 'I Spent 7 Days in Solitary Confinement',
        channelName: 'MrBeast',
        channelAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        views: '84M views',
        uploadedAt: '3 weeks ago',
        duration: '20:15',
        thumbnail: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&auto=format&fit=crop&q=80'
      }
    ],
    shorts: [
      {
        id: 'trs-1',
        title: 'Can you survive a 100ft drop into foam pit? 😱',
        views: '38M views',
        thumbnail: 'https://images.unsplash.com/photo-1507499739999-097706ad8914?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'trs-2',
        title: 'Giving $10,000 to the last person to blink',
        views: '54M views',
        thumbnail: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'trs-3',
        title: 'Trick shot made from a flying helicopter! 🚁',
        views: '22M views',
        thumbnail: 'https://images.unsplash.com/photo-1534158914592-062992fbe900?w=600&auto=format&fit=crop&q=80'
      },
      {
        id: 'trs-4',
        title: 'Physics experiment that defies gravity',
        views: '19M views',
        thumbnail: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=600&auto=format&fit=crop&q=80'
      }
    ]
  }
};
