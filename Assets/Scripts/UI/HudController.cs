using System.Collections.Generic;
using UnityEngine;
using BagelCity.Economy;
using BagelCity.Interaction;
using BagelCity.Player;
using BagelCity.World;

namespace BagelCity.UI
{
    /// <summary>Phase 1 HUD (IMGUI): health, cash, interaction prompt, notifications. Black / gold / white.</summary>
    public class HudController : MonoBehaviour
    {
        public PlayerStats stats;
        public InteractionSensor sensor;
        public PlayerController controller;

        static readonly Color Gold = new Color(0.83f, 0.69f, 0.22f);
        static readonly Color Panel = new Color(0f, 0f, 0f, 0.65f);

        class Note { public string text; public float until; }
        readonly List<Note> notes = new List<Note>();
        GUIStyle big, mid, small;
        CityGenerator city;

        void OnEnable() { if (stats != null) stats.Message += OnMessage; }
        void Start() { stats.Message += OnMessage; city = FindFirstObjectByType<CityGenerator>(); }
        void OnDisable() { if (stats != null) stats.Message -= OnMessage; }

        void OnMessage(string t) { notes.Add(new Note { text = t, until = Time.time + 3f }); if (notes.Count > 5) notes.RemoveAt(0); }

        static void Fill(Rect r, Color c)
        {
            var o = GUI.color; GUI.color = c; GUI.DrawTexture(r, Texture2D.whiteTexture); GUI.color = o;
        }

        void OnGUI()
        {
            if (stats == null) return;
            float s = Screen.height / 1080f;
            GUI.matrix = Matrix4x4.Scale(new Vector3(s, s, 1f));
            float W = Screen.width / s, H = 1080f;

            if (big == null)
            {
                big = new GUIStyle(GUI.skin.label) { fontSize = 34, fontStyle = FontStyle.Bold, alignment = TextAnchor.MiddleRight };
                mid = new GUIStyle(GUI.skin.label) { fontSize = 26, fontStyle = FontStyle.Bold, alignment = TextAnchor.MiddleCenter };
                small = new GUIStyle(GUI.skin.label) { fontSize = 18, alignment = TextAnchor.MiddleLeft };
            }

            // Brand
            big.normal.textColor = Gold;
            var left = new GUIStyle(big) { alignment = TextAnchor.MiddleLeft, fontSize = 26 };
            GUI.Label(new Rect(30, 20, 400, 40), "BAGEL CITY", left);

            // Cash
            Fill(new Rect(W - 330, 20, 300, 56), Panel);
            Fill(new Rect(W - 330, 74, 300, 2), Gold);
            big.normal.textColor = Gold;
            GUI.Label(new Rect(W - 330, 20, 285, 56), "$" + stats.Cash.ToString("N0"), big);

            // Street name
            if (city != null && controller != null)
            {
                string street = city.GetStreetAt(controller.transform.position);
                if (!string.IsNullOrEmpty(street))
                {
                    Fill(new Rect(W / 2 - 220, 20, 440, 44), Panel);
                    Fill(new Rect(W / 2 - 220, 62, 440, 2), Gold);
                    mid.normal.textColor = Gold;
                    GUI.Label(new Rect(W / 2 - 220, 20, 440, 44), street.ToUpper(), mid);
                }
            }

            // Health
            Fill(new Rect(30, H - 70, 340, 36), Panel);
            Fill(new Rect(34, H - 66, 332f * stats.Health / stats.MaxHealth, 28), new Color(0.85f, 0.2f, 0.2f));
            small.normal.textColor = Color.white;
            GUI.Label(new Rect(44, H - 70, 320, 36), "HP " + stats.Health + " / " + stats.MaxHealth, small);

            // Prompt
            if (sensor != null && !string.IsNullOrEmpty(sensor.CurrentPrompt))
            {
                Fill(new Rect(W / 2 - 260, H - 190, 520, 56), Panel);
                mid.normal.textColor = Color.white;
                GUI.Label(new Rect(W / 2 - 260, H - 190, 520, 56), sensor.CurrentPrompt, mid);
            }

            // Notifications
            notes.RemoveAll(n => Time.time > n.until);
            for (int i = 0; i < notes.Count; i++)
            {
                small.normal.textColor = Gold;
                GUI.Label(new Rect(W - 330, 90 + i * 28, 300, 28), notes[i].text, new GUIStyle(small) { alignment = TextAnchor.MiddleRight, normal = { textColor = Gold } });
            }

            // Controls hint
            small.normal.textColor = new Color(1, 1, 1, 0.6f);
            GUI.Label(new Rect(30, 64, 700, 28), "WASD move · Shift sprint · Ctrl walk · Space jump · E interact · Esc free cursor", small);
        }
    }
}
