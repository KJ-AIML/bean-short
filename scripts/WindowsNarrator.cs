using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Speech.AudioFormat;
using System.Speech.Synthesis;
using System.Text;

// Local fallback for PCs with a Windows desktop English voice and .NET Framework.
public static class WindowsNarrator {
    public static void Record(string work, int rate) {
        string[] lines = File.ReadAllLines(Path.Combine(work, "sapi-lines.txt"));
        var allMarks = new List<string>();
        for (int index = 0; index < lines.Length; index++) {
            string text = Encoding.UTF8.GetString(Convert.FromBase64String(lines[index]));
            var marks = new List<string>();
            using (var voice = new SpeechSynthesizer()) {
                var installed = voice.GetInstalledVoices().FirstOrDefault(v => v.Enabled && v.VoiceInfo.Culture.TwoLetterISOLanguageName == "en");
                if (installed == null) throw new InvalidOperationException("Install an English Windows desktop voice or configure offline Kokoro.");
                voice.SelectVoice(installed.VoiceInfo.Name);
                voice.Rate = rate;
                // Speech progress timestamps from the Windows desktop engine use its 16 kHz clock.
                voice.SetOutputToWaveFile(Path.Combine(work, index + "-native.wav"), new SpeechAudioFormatInfo(16000, AudioBitsPerSample.Sixteen, AudioChannel.Mono));
                voice.SpeakProgress += (sender, e) => marks.Add(string.Format(CultureInfo.InvariantCulture, "[{0},{1},{2:F6}]", e.CharacterPosition, e.CharacterPosition + e.CharacterCount, e.AudioPosition.TotalSeconds));
                voice.Speak(text);
            }
            allMarks.Add("[" + string.Join(",", marks) + "]");
        }
        File.WriteAllText(Path.Combine(work, "marks.json"), "[" + string.Join(",", allMarks) + "]", new UTF8Encoding(false));
    }
}
