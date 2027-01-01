export type BlogBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "code"; label?: string; code: string }
  | { type: "note"; text: string };

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  date: string; // YYYY-MM-DD
  readTime: string;
  category: string;
  author: string;
  content: BlogBlock[];
}

/**
 * To publish a new blog post, add a new object at the TOP of this array.
 * /blog, /blog/[slug], and /sitemap.xml update automatically on the next build.
 */
export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "why-phone-to-laptop-transfers-were-slow",
    title: "Why Sending a File From My Phone Was Way Slower Than From My Laptop",
    excerpt:
      "Transfers looked fine until I tested uploading a bigger video from my phone over Wi-Fi and watched it crawl around 400 KB/s. Here is what was actually slowing it down.",
    date: "2027-01-01",
    readTime: "4 min read",
    category: "Performance",
    author: "Ayush Verma",
    content: [
      {
        type: "paragraph",
        text: "When I first tested InstaShare between two tabs on my laptop, everything felt snappy. Then I picked up my phone, sent a video back to the laptop on the exact same Wi-Fi, and watched the speed hover around 400 KB/s. That didn't make any sense for local Wi-Fi.",
      },
      {
        type: "paragraph",
        text: "So I dug into the transfer loop and the browser's WebRTC behavior. It turned out to be a mix of my own code and a few annoying habits mobile browsers have.",
      },
      { type: "heading", text: "1. Reading 64 KB at a time from disk was hurting" },
      {
        type: "paragraph",
        text: "My first version sliced the file in 64 KB pieces, waited for each slice to turn into an ArrayBuffer, copied it into a new buffer with a header, and waited on backpressure inside the same tight loop. On a desktop CPU you barely notice that overhead. On a phone, it adds up fast.",
      },
      {
        type: "paragraph",
        text: "Changing the read pattern made the biggest code-level difference:",
      },
      {
        type: "list",
        items: [
          "Read 4 MB batches from the File object instead of awaiting every 64 KB.",
          "Pick the chunk size from pc.sctp.maxMessageSize (up to 256 KB on Chromium browsers) and fall back to 64 KB when needed.",
          "Bump the send buffer threshold from 1 MB / 256 KB up to 8 MB / 2 MB so the pipe doesn't keep stalling.",
          "Skip the async wait completely when bufferedAmount is already below the ceiling.",
          "Update React progress UI every 120 ms instead of spamming state changes.",
        ],
      },
      { type: "heading", text: "2. Phone Wi-Fi uploads are weaker than downloads" },
      {
        type: "paragraph",
        text: "Even after cleaning up the code, phones still tend to send slower than laptops. Most phones cut transmit power to save battery, and half the time the phone was quietly sitting on 2.4 GHz while my laptop was on 5 GHz. Moving both onto 5 GHz helped immediately.",
      },
      {
        type: "paragraph",
        text: "I also noticed that the moment the phone screen dimmed or I switched apps to check a message, Android slowed down the tab. Keeping the screen awake during a big file transfer is boring advice, but it actually matters.",
      },
      { type: "heading", text: "3. Checking whether traffic stayed on local Wi-Fi" },
      {
        type: "paragraph",
        text: "One more thing worth checking: I added a small stats lookup when the DataChannel opens so the Connection tab prints the winning candidate pair.",
      },
      {
        type: "code",
        label: "Connection tab log",
        code: "Active route: host ↔ host (udp)    // Direct local Wi-Fi\nActive route: srflx ↔ srflx (udp)  // Went through router NAT",
      },
      {
        type: "paragraph",
        text: "If you ever see srflx ↔ srflx when both devices are sitting right next to each other, your home router might be hairpinning traffic and capping the speed. When it says host ↔ host, you know it's moving straight across the local network.",
      },
      {
        type: "note",
        text: "If you're testing a large upload from a phone: stay on the tab, turn off battery saver for a minute, and put both devices on 5 GHz Wi-Fi if your router supports it.",
      },
    ],
  },
  {
    slug: "webrtc-mdns-local-hostname-gotcha",
    title: "The Weird WebRTC Bug Where Signaling Worked Fine — Then ICE Stayed Stuck on 'new'",
    excerpt:
      "My FastAPI WebSocket logs looked completely green. Both tabs exchanged the offer, answer, and ICE candidates with zero errors. Still, nothing connected.",
    date: "2026-12-30",
    readTime: "5 min read",
    category: "WebRTC",
    author: "Ayush Verma",
    content: [
      {
        type: "paragraph",
        text: "Debugging WebRTC can make you question your sanity for an hour straight. Everything in my FastAPI signaling server worked on the first try — peer 1 got peer-joined, peer 2 got peer-ack, offer went through, answer came back, and both browsers logged 'Added remote ICE candidate' with zero errors.",
      },
      {
        type: "paragraph",
        text: "And yet the UI just sat there saying 'Negotiating WebRTC (closed)...' with ICE state stuck on new.",
      },
      { type: "heading", text: "What finally gave it away" },
      {
        type: "paragraph",
        text: "I stopped guessing and printed the actual address inside event.candidate.address in the Connection tab. Both tabs were printing something like this:",
      },
      {
        type: "code",
        label: "What Chrome & Edge actually sent",
        code: "Gathered ICE (host udp 80722026-bd00-40dc-a751-68ad0fab6e4b.local)\nGathered ICE (host udp b6192fbb-42a0-4657-b2ff-66308079bf98.local)",
      },
      {
        type: "paragraph",
        text: "No 192.168.x.x. No 127.0.0.1. Just random UUIDs ending in .local.",
      },
      {
        type: "paragraph",
        text: "Modern browsers do this on purpose to stop random websites from reading your local IP address. It's called mDNS masking. Normally the OS resolves that .local name over UDP port 5353, except on plenty of Windows setups — especially with a firewall rule, VPN, or stricter browser like Brave — it simply fails silently.",
      },
      { type: "heading", text: "How I handled it (local vs deployed)" },
      {
        type: "list",
        items: [
          "On a local Wi-Fi run: FastAPI already sees the device's real LAN IP in websocket.client.host. When RESOLVE_MDNS_LOCAL=true, my relay swaps the .local UUID for the real IP (and uses the host PC's LAN IP if someone opened localhost by mistake).",
          "On the deployed site: STUN discovery (LAN-only mode unchecked) hands back a real IPv4 candidate automatically. And remember, STUN doesn't carry your file — once ICE checks finish, WebRTC still picks host ↔ host when both devices share the same Wi-Fi.",
          "On Brave specifically: if WebRTC IP handling policy is set to 'Disable non-proxied UDP', direct peer-to-peer just won't work until you switch it back to Default.",
        ],
      },
      {
        type: "heading",
        text: "One more mistake I caught at the same time",
      },
      {
        type: "paragraph",
        text: "My earlier local test had saved lanOnly: true inside localStorage. So even after I changed the default in code for the deployed site, my own browser kept using the old cached setting! Checking the first 5 lines of the live handshake log saved me from chasing a ghost bug.",
      },
      {
        type: "note",
        text: "If you ever build a WebRTC app, build a small in-app log panel on day one. Seeing signaling state, ICE state, and candidate addresses right inside the page beats clicking around blindly.",
      },
    ],
  },
  {
    slug: "why-i-built-instashare-in-the-browser",
    title: "Why I Built a Browser File-Sharing App (And Stopped Emailing Myself PDFs)",
    excerpt:
      "I just wanted to move a file from my Windows laptop to my phone without a cable, a cloud upload, or a compressed WhatsApp copy. That turned into InstaShare.",
    date: "2026-12-28",
    readTime: "3 min read",
    category: "Build Log",
    author: "Ayush Verma",
    content: [
      {
        type: "paragraph",
        text: "Almost everyone has done this: you finish something on your laptop, need it on your phone for five seconds, and end up emailing it to yourself or dropping it into a WhatsApp chat with your own number. It works, sure, until it's a 300 MB video or a photo you didn't want compressed to mush.",
      },
      {
        type: "paragraph",
        text: "Apple users have AirDrop and rarely think about this problem. Everyone switching between Windows, Android, Linux, macOS, and iOS still deals with cables, login walls, or weird file-size caps.",
      },
      { type: "heading", text: "What I wanted instead" },
      {
        type: "list",
        items: [
          "Open a link, get a 6-character code, join from the second device. No accounts.",
          "Works on whatever browser is already on the phone or laptop — nothing to install.",
          "Strict 2-person rooms so nobody else randomly joins the session.",
          "Files go straight from device A to device B instead of sitting on a server somewhere.",
        ],
      },
      { type: "heading", text: "Splitting the job cleanly" },
      {
        type: "paragraph",
        text: "The backend is a small FastAPI WebSocket server whose only job is playing matchmaker. It stores active rooms in memory (protected by an asyncio.Lock so two quick joins can't sneak a third person in), relays the tiny WebRTC setup messages, and deletes the room as soon as everyone leaves.",
      },
      {
        type: "paragraph",
        text: "Once both browsers shake hands, the WebRTC DataChannel handles every file chunk and quick text snippet directly. Even if the signaling socket drops mid-transfer, the live DataChannel stays open until you actually close the tab or hit Leave.",
      },
      { type: "heading", text: "Where it goes from here" },
      {
        type: "paragraph",
        text: "I'm still tweaking it as I use it every day — keeping a proper offline LAN workflow, improving mobile speeds, and writing down what actually breaks when real browsers talk to each other. If you run into a bug on your setup, send over the log from the Connection tab through the Contact page.",
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}

export function formatBlogDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
