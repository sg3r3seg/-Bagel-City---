using UnityEngine;

namespace BagelCity.World
{
    /// <summary>Moves the sun and blends ambient light through a 24h cycle.</summary>
    public class DayNightCycle : MonoBehaviour
    {
        public Light sun;
        [Range(0f, 24f)] public float timeOfDay = 10f;
        public float dayLengthMinutes = 24f;
        public Color dayAmbient = new Color(0.55f, 0.62f, 0.72f);
        public Color nightAmbient = new Color(0.04f, 0.05f, 0.09f);
        public Color sunsetColor = new Color(1f, 0.55f, 0.25f);

        void Update()
        {
            timeOfDay = (timeOfDay + Time.deltaTime * 24f / (dayLengthMinutes * 60f)) % 24f;
            Apply();
        }

        void OnValidate() { if (sun != null) Apply(); }

        void Apply()
        {
            float angle = timeOfDay / 24f * 360f - 90f;
            float h = Mathf.Clamp01(Mathf.Sin(angle * Mathf.Deg2Rad));
            sun.transform.rotation = Quaternion.Euler(angle, 170f, 0f);
            sun.intensity = Mathf.Lerp(0f, 1.3f, Mathf.SmoothStep(0f, 1f, h * 2f));
            sun.color = Color.Lerp(sunsetColor, Color.white, Mathf.Clamp01(h * 2.5f));
            RenderSettings.sun = sun;
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = Color.Lerp(nightAmbient, dayAmbient, h);
        }
    }
}
