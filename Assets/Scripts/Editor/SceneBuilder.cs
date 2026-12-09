#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.SceneManagement;
using BagelCity.Core;
using BagelCity.World;

namespace BagelCity.Editor
{
    /// <summary>
    /// BAGEL CITY menu: creates the URP pipeline assets, city materials and the Downtown scene.
    /// Also callable from the command line:
    ///   Unity -batchmode -quit -projectPath . -executeMethod BagelCity.Editor.SceneBuilder.BuildPhase1
    /// </summary>
    public static class SceneBuilder
    {
        const string ScenePath = "Assets/Scenes/Downtown.unity";

        [InitializeOnLoadMethod]
        static void AutoBuildOnFirstOpen()
        {
            if (File.Exists(ScenePath) || Application.isBatchMode) return;
            EditorApplication.delayCall += () => { if (!File.Exists(ScenePath)) BuildPhase1(); };
        }

        [MenuItem("BAGEL CITY/Phase 1/Build Downtown Scene")]
        public static void BuildPhase1()
        {
            EnsureFolder("Assets/Settings");
            EnsureFolder("Assets/Materials/City");
            EnsureUrp();

            var mats = new[]
            {
                Mat("Asphalt", new Color(0.12f, 0.12f, 0.13f), 0.2f),
                Mat("Sidewalk", new Color(0.55f, 0.55f, 0.56f), 0.1f),
                Mat("Grass", new Color(0.18f, 0.45f, 0.17f), 0.05f),
                Mat("Line", new Color(0.95f, 0.95f, 0.9f), 0.1f),
                Mat("Trunk", new Color(0.30f, 0.20f, 0.10f), 0.05f),
                Mat("Foliage", new Color(0.12f, 0.38f, 0.14f), 0.05f),
                Mat("Gold", new Color(0.83f, 0.69f, 0.22f), 0.8f),
                Mat("Glass", new Color(0.35f, 0.55f, 0.7f), 0.95f),
                Mat("BuildingGrey", new Color(0.42f, 0.44f, 0.48f), 0.4f),
                Mat("BuildingSand", new Color(0.68f, 0.62f, 0.52f), 0.3f),
                Mat("BuildingBrick", new Color(0.50f, 0.27f, 0.22f), 0.2f),
                Mat("BuildingBlue", new Color(0.30f, 0.40f, 0.55f), 0.6f),
                Mat("BuildingBlack", new Color(0.08f, 0.08f, 0.09f), 0.5f),
            };

            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            var cityGo = new GameObject("BAGEL CITY - Downtown");
            var city = cityGo.AddComponent<CityGenerator>();
            city.asphalt = mats[0]; city.sidewalk = mats[1]; city.grass = mats[2]; city.lineMat = mats[3];
            city.trunk = mats[4]; city.foliage = mats[5]; city.gold = mats[6]; city.glass = mats[7];
            city.buildingMaterials = new[] { mats[8], mats[9], mats[10], mats[11], mats[12] };
            city.Generate();

            var sunGo = new GameObject("Sun");
            var sun = sunGo.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.shadows = LightShadows.Soft;
            var cycle = sunGo.AddComponent<DayNightCycle>();
            cycle.sun = sun;

            var boot = new GameObject("GameBootstrap").AddComponent<GameBootstrap>();
            boot.spawnPoint = city.SpawnPoint;

            var camGo = new GameObject("Main Camera") { tag = "MainCamera" };
            camGo.AddComponent<Camera>();
            camGo.AddComponent<AudioListener>();

            EditorSceneManager.SaveScene(scene, ScenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
            AssetDatabase.SaveAssets();
            Debug.Log("[BAGEL CITY] Downtown scene created. Press Play.");
        }

        [MenuItem("BAGEL CITY/Build/Windows 64-bit")]
        public static void BuildWindows()
        {
            Directory.CreateDirectory("Build/Windows");
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                locationPathName = "Build/Windows/BagelCity.exe",
                target = BuildTarget.StandaloneWindows64,
                options = BuildOptions.None
            });
            Debug.Log("[BAGEL CITY] Build result: " + report.summary.result);
        }

        static void EnsureUrp()
        {
            const string pipePath = "Assets/Settings/BagelCity_URP.asset";
            if (AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(pipePath) != null) return;
            var rendererData = ScriptableObject.CreateInstance<UniversalRendererData>();
            AssetDatabase.CreateAsset(rendererData, "Assets/Settings/BagelCity_Renderer.asset");
            var pipeline = UniversalRenderPipelineAsset.Create(rendererData);
            AssetDatabase.CreateAsset(pipeline, pipePath);
            GraphicsSettings.defaultRenderPipeline = pipeline;
            for (int i = 0; i < QualitySettings.names.Length; i++)
            {
                QualitySettings.SetQualityLevel(i, false);
                QualitySettings.renderPipeline = pipeline;
            }
            AssetDatabase.SaveAssets();
        }

        static Material Mat(string name, Color color, float smoothness)
        {
            string path = $"Assets/Materials/City/{name}.mat";
            var m = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (m != null) return m;
            m = new Material(Shader.Find("Universal Render Pipeline/Lit"));
            m.SetColor("_BaseColor", color);
            m.SetFloat("_Smoothness", smoothness);
            AssetDatabase.CreateAsset(m, path);
            return m;
        }

        static void EnsureFolder(string path)
        {
            if (AssetDatabase.IsValidFolder(path)) return;
            string parent = Path.GetDirectoryName(path).Replace('\\', '/');
            AssetDatabase.CreateFolder(parent, Path.GetFileName(path));
        }
    }
}
#endif
