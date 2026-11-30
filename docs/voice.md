# Voice interaction

Choose **English / Hinglish** for Indian English recognition or **हिन्दी / Hinglish** for Hindi recognition. Each participant may set their own language in the app. Hinglish is a set of supported code-mixed phrases and work terms. Recogniser handling of code-mix depends on the browser. [Web Speech API specification](https://webaudio.github.io/web-speech-api/)

The first microphone use opens the consent dialog. Wait for **Listening**, speak one turn, and wait for the readback. Tap the microphone again to stop the capture. Interim words appear as they arrive. Only a final result reaches the parser. Microphone capture stops before synthesis and is disabled during readback. You can stop or replay playback.

| Goal | English examples | Hindi or Hinglish examples |
| --- | --- | --- |
| State an agreement | “Thirty-seven stitching pieces at twelve point five rupees per piece.” | “३७ पीस सिलाई, हर पीस के बारह रुपये पचास पैसे।” |
| Give a missing detail | “Eight rupees.” | “आठ रुपये।” |
| Confirm a readback | “Yes” or “confirm” | “हाँ” or “haan” |
| Correct, cancel or decline | “Correct”, “cancel” or “decline” | “सुधार”, “रद्द करें” or “नहीं” |
| Start a corrected agreement | “Revise” | “नया संस्करण” |
| Report a delivery | “Delivered 100, accepted 96, rejected 4.” | “100 pieces diye, 96 accept hue aur 4 reject hue.” |
| Report a payment | “I received seven hundred and twenty rupees.” | “720 rupaye mile.” |
| Ask for the balance | “What is my outstanding balance?” | “Mere kitne paise baaki hain?” |
| Hear the prompt or readback again | “Repeat” | “दोबारा” |

When the API finds missing or conflicting terms, it asks for one detail and keeps the parsed fields it can validate. If the recogniser returns conflicting monetary alternatives, that field requires clarification. A low-confidence result without alternatives asks for repetition. Readbacks and explicit confirmation remain required. `Yes` alone cannot be used as a worker’s restatement.

If speech is unclear or absent, try again with one speaker. After two unclear turns the app offers transcript entry. Permission denial, missing devices, recognition service failures and missing synthesis voices give visible recovery messages. A quiet location can help with actual recognition. The browser does not provide a reliable accent, overlap or acoustic noise measurement.

The app tries the selected synthesis locale first, then a voice for the same language. When no matching voice is installed, the readback stays visible. See [troubleshooting](troubleshooting.md) for Chrome settings and operating system voice packs.
