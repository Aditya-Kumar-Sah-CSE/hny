# Optional Hinglish Voice Clips (Drop-In Folder)

No robotic TTS, fake voices, or unlicensed Instagram/YouTube audio is bundled.
You can drop your own natural Hindi/Hinglish voice recordings (MP3/M4A/WAV,
recorded with a phone mic or WhatsApp voice note converted to MP3) right here,
then flip `VOICES_ENABLED: true` inside `js/app.js`.

## Supported Filenames & Suggested Original Scripts

| File | Stage | Suggested Hinglish Line |
|------|-------|-------------------------|
| `bye-1.mp3` | Goodbye 2026 (Beat 1) | "Arey bhai, 2026 khatam! Ab 2027 ki baari!" |
| `bye-2.mp3` | Goodbye 2026 (Beat 2) | "Kya matlab ek aur saal nikal gaya? Ab toh sudhar jao!" |
| `bye-3.mp3` | Goodbye 2026 (Beat 3) | "2026 ko tata, bye-bye! You survived!" |
| `ny-1.mp3` | Welcome 2027 | "Arey bhai, naya saal aa gaya! 2027 mein machayenge!" |
| `ny-2.mp3` | Random Wish click | "Resolution toh bana lo pehle... fir todna!" |
| `ny-3.mp3` | Surprise Reveal | "Happy New Year mere bhai! Is baar pakka kuch bada karenge!" |

When enabled, clips automatically duck the background music smoothly and
never overlap each other. Keeping `VOICES_ENABLED: false` prevents any 404
console errors until you add your recordings.

