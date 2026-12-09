using System.Collections.Generic;
using UnityEngine;
using BagelCity.Interaction;

namespace BagelCity.World
{
    /// <summary>
    /// Builds the Phase 1 playable Downtown district: road grid, sidewalks, lane marks,
    /// buildings, a park, a bagel shop and cash pickups. Geometry is baked into the scene
    /// by the editor tool (BAGEL CITY menu) so builds do not depend on runtime shader lookups.
    /// </summary>
    public class CityGenerator : MonoBehaviour
    {
        [Header("Layout")]
        public int blocksX = 4;
        public int blocksZ = 4;
        public float blockSize = 70f;
        public float roadWidth = 16f;
        public float sidewalkWidth = 3f;
        public int seed = 1337;

        [Header("Materials")]
        public Material asphalt, sidewalk, grass, lineMat, trunk, foliage, gold, glass;
        public Material[] buildingMaterials;

        [Header("Street names")]
        public string[] northSouthStreets =
        {
            "Bagel City Ave", "Bagel Mer City St", "Golden Bagel Blvd", "Sesame Way", "Cream Cheese Lane"
        };
        public string[] eastWestStreets =
        {
            "Bagel Mer City Blvd", "Bagel City Road", "Lox Street", "Poppy Seed Ave", "Baker's Row"
        };

        public Transform SpawnPoint;
        const string RootName = "Generated";

        [ContextMenu("Generate")]
        public void Generate()
        {
            Clear();
            var root = new GameObject(RootName).transform;
            root.SetParent(transform, false);
            var rng = new System.Random(seed);

            float pitch = blockSize + roadWidth;
            float totalX = blocksX * pitch + roadWidth;
            float totalZ = blocksZ * pitch + roadWidth;

            Box("Roads", root, new Vector3(0, -0.1f, 0), new Vector3(totalX + 60f, 0.2f, totalZ + 60f), asphalt);

            // Lane markings (dashed centre lines)
            for (int i = 0; i <= blocksX; i++)
            {
                float x = -totalX / 2f + roadWidth / 2f + i * pitch;
                for (float z = -totalZ / 2f + 4f; z < totalZ / 2f - 2f; z += 9f)
                    Box("Line", root, new Vector3(x, 0.02f, z), new Vector3(0.3f, 0.04f, 4f), lineMat, false);
            }
            for (int j = 0; j <= blocksZ; j++)
            {
                float z = -totalZ / 2f + roadWidth / 2f + j * pitch;
                for (float x = -totalX / 2f + 4f; x < totalX / 2f - 2f; x += 9f)
                    Box("Line", root, new Vector3(x, 0.02f, z), new Vector3(4f, 0.04f, 0.3f), lineMat, false);
            }

            int parkIndex = (blocksZ / 2) * blocksX + blocksX / 2;
            int shopIndex = parkIndex - 1;
            Vector3 parkCentre = Vector3.zero;

            for (int iz = 0; iz < blocksZ; iz++)
            for (int ix = 0; ix < blocksX; ix++)
            {
                int index = iz * blocksX + ix;
                float cx = -totalX / 2f + roadWidth + blockSize / 2f + ix * pitch;
                float cz = -totalZ / 2f + roadWidth + blockSize / 2f + iz * pitch;
                var centre = new Vector3(cx, 0, cz);

                Box("Sidewalk", root, centre + Vector3.up * 0.1f, new Vector3(blockSize, 0.2f, blockSize), sidewalk);
                BuildSign(root, centre, Vector3.left, StreetName(northSouthStreets, ix));
                BuildSign(root, centre, Vector3.right, StreetName(northSouthStreets, ix + 1));
                BuildSign(root, centre, Vector3.back, StreetName(eastWestStreets, iz));
                BuildSign(root, centre, Vector3.forward, StreetName(eastWestStreets, iz + 1));

                if (index == parkIndex) { parkCentre = centre; BuildPark(root, centre, rng); continue; }
                if (index == shopIndex) { BuildShop(root, centre); continue; }
                BuildBuildings(root, centre, rng, new Vector2(ix - (blocksX - 1) / 2f, iz - (blocksZ - 1) / 2f));
            }

            // Spawn on the park's south edge, on the sidewalk
            var spawn = new GameObject("PlayerSpawn").transform;
            spawn.SetParent(root, false);
            spawn.position = parkCentre + new Vector3(0, 0.3f, -blockSize / 2f + 6f);
            SpawnPoint = spawn;
        }

        static string StreetName(string[] names, int i) =>
            names != null && i >= 0 && i < names.Length ? names[i] : "Bagel City Street " + (i + 1);

        /// <summary>Name of the street the world position is on (or next to); "" inside a block.</summary>
        public string GetStreetAt(Vector3 world)
        {
            Vector3 p = transform.InverseTransformPoint(world);
            float pitch = blockSize + roadWidth;
            float totalX = blocksX * pitch + roadWidth;
            float totalZ = blocksZ * pitch + roadWidth;
            float x0 = -totalX / 2f + roadWidth / 2f;
            float z0 = -totalZ / 2f + roadWidth / 2f;
            int i = Mathf.Clamp(Mathf.RoundToInt((p.x - x0) / pitch), 0, blocksX);
            int j = Mathf.Clamp(Mathf.RoundToInt((p.z - z0) / pitch), 0, blocksZ);
            float dx = Mathf.Abs(p.x - (x0 + i * pitch));
            float dz = Mathf.Abs(p.z - (z0 + j * pitch));
            float reach = roadWidth / 2f + sidewalkWidth + 2f;
            if (dx > reach && dz > reach) return "";
            return dx <= dz ? StreetName(northSouthStreets, i) : StreetName(eastWestStreets, j);
        }

        void BuildSign(Transform root, Vector3 blockCentre, Vector3 dirToRoad, string text)
        {
            Vector3 basePos = blockCentre + dirToRoad * (blockSize / 2f - 0.8f);
            var rot = Quaternion.LookRotation(-dirToRoad);
            var sign = new GameObject("StreetSign: " + text).transform;
            sign.SetParent(root, false);
            sign.position = basePos;
            Box("Pole", sign, basePos + Vector3.up * 1.7f, new Vector3(0.15f, 3f, 0.15f), buildingMaterials[4]);
            var plate = Box("Plate", sign, basePos + Vector3.up * 3.2f, new Vector3(4.2f, 0.8f, 0.1f), buildingMaterials[4], false);
            plate.transform.rotation = rot;

            var tgo = new GameObject("Text");
            tgo.transform.SetParent(sign, false);
            tgo.transform.position = basePos + Vector3.up * 3.2f + dirToRoad * 0.08f;
            tgo.transform.rotation = rot;
            var tm = tgo.AddComponent<TextMesh>();
            tm.text = text;
            tm.anchor = TextAnchor.MiddleCenter;
            tm.alignment = TextAlignment.Center;
            tm.fontSize = 64;
            tm.characterSize = 0.045f * (text.Length > 18 ? 0.8f : 1f);
            tm.color = new Color(0.83f, 0.69f, 0.22f);
        }

        public void Clear()
        {
            var old = transform.Find(RootName);
            if (old == null) return;
            if (Application.isPlaying) Destroy(old.gameObject); else DestroyImmediate(old.gameObject);
        }

        void BuildBuildings(Transform root, Vector3 centre, System.Random rng, Vector2 gridFromCentre)
        {
            float inner = blockSize - sidewalkWidth * 2f;
            float lot = inner / 2f;
            float centrality = 1f - Mathf.Clamp01(gridFromCentre.magnitude / 2.5f); // taller downtown core
            for (int a = 0; a < 2; a++)
            for (int b = 0; b < 2; b++)
            {
                float margin = 1.5f + (float)rng.NextDouble() * 2f;
                float w = lot - margin * 2f;
                float d = lot - margin * 2f;
                float h = 10f + (float)rng.NextDouble() * 20f + centrality * (20f + (float)rng.NextDouble() * 45f);
                var pos = centre + new Vector3((a - 0.5f) * lot, 0.2f + h / 2f, (b - 0.5f) * lot);
                var mat = buildingMaterials[rng.Next(buildingMaterials.Length)];
                Box("Building", root, pos, new Vector3(w, h, d), mat);
            }
        }

        void BuildPark(Transform root, Vector3 centre, System.Random rng)
        {
            Box("Grass", root, centre + Vector3.up * 0.25f, new Vector3(blockSize - 2f, 0.1f, blockSize - 2f), grass);
            for (int i = 0; i < 18; i++)
            {
                float x = ((float)rng.NextDouble() - 0.5f) * (blockSize - 10f);
                float z = ((float)rng.NextDouble() - 0.5f) * (blockSize - 10f);
                if (Mathf.Abs(x) < 4f && z < -blockSize / 2f + 14f) continue;
                var tp = centre + new Vector3(x, 0, z);
                Box("TreeTrunk", root, tp + Vector3.up * 2.2f, new Vector3(0.6f, 4f, 0.6f), trunk);
                var crown = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                crown.name = "TreeCrown";
                crown.transform.SetParent(root, false);
                crown.transform.position = tp + Vector3.up * 5.5f;
                crown.transform.localScale = Vector3.one * (3.5f + (float)rng.NextDouble() * 1.5f);
                crown.GetComponent<Renderer>().sharedMaterial = foliage;
            }
            // cash pickups scattered in the park
            for (int i = 0; i < 6; i++)
            {
                float x = ((float)rng.NextDouble() - 0.5f) * (blockSize - 16f);
                float z = ((float)rng.NextDouble() - 0.5f) * (blockSize - 16f);
                var pos = centre + new Vector3(x, 1.2f, z);
                var go = new GameObject("CashPickup");
                go.transform.SetParent(root, false);
                go.transform.position = pos;
                Box("Visual", go.transform, pos, new Vector3(0.6f, 0.9f, 0.1f), gold, false);
                var trig = go.AddComponent<SphereCollider>();
                trig.isTrigger = true;
                trig.radius = 1.5f;
                go.AddComponent<CashPickup>().amount = 25 + 25 * rng.Next(0, 3);
            }
        }

        void BuildShop(Transform root, Vector3 centre)
        {
            Box("ShopBody", root, centre + new Vector3(0, 4.2f, 0), new Vector3(26f, 8f, 18f), gold);
            Box("ShopGlass", root, centre + new Vector3(0, 2.5f, -9.05f), new Vector3(22f, 4f, 0.2f), glass, false);
            Box("ShopRoofSign", root, centre + new Vector3(0, 9.2f, -9f), new Vector3(16f, 2.4f, 0.6f), buildingMaterials[0], false);
            var counter = Box("BagelShopCounter", root, centre + new Vector3(0, 1.2f, -12f), new Vector3(6f, 1f, 1.5f), buildingMaterials[0]);
            var trig = counter.AddComponent<BoxCollider>();
            trig.isTrigger = true;
            trig.size = new Vector3(1.3f, 3f, 2.5f);
            counter.AddComponent<BagelShopCounter>();
        }

        static GameObject Box(string name, Transform parent, Vector3 worldPos, Vector3 scale, Material mat, bool collider = true)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.position = worldPos;
            go.transform.localScale = scale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            if (!collider)
            {
                var c = go.GetComponent<Collider>();
                if (Application.isPlaying) Destroy(c); else DestroyImmediate(c);
            }
            return go;
        }
    }
}
