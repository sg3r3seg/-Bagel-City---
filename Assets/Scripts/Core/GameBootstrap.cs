using UnityEngine;
using BagelCity.Economy;
using BagelCity.Interaction;
using BagelCity.Player;
using BagelCity.UI;

namespace BagelCity.Core
{
    /// <summary>Spawns player, camera and HUD at the spawn point when the scene starts.</summary>
    public class GameBootstrap : MonoBehaviour
    {
        public Transform spawnPoint;

        void Start()
        {
            Vector3 pos = spawnPoint != null ? spawnPoint.position : new Vector3(0, 2, 0);

            var player = new GameObject("Player");
            player.SetActive(false);
            var cc = player.AddComponent<CharacterController>();
            cc.height = 1.8f; cc.radius = 0.35f; cc.center = new Vector3(0, 0.9f, 0);
            cc.stepOffset = 0.3f; cc.slopeLimit = 50f; cc.skinWidth = 0.03f;
            player.transform.position = pos + Vector3.up * 0.1f;

            var body = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            Destroy(body.GetComponent<Collider>());
            body.transform.SetParent(player.transform, false);
            body.transform.localPosition = new Vector3(0, 0.9f, 0);
            body.transform.localScale = new Vector3(0.7f, 0.9f, 0.7f);
            body.GetComponent<Renderer>().material.color = new Color(0.95f, 0.95f, 0.95f);
            var nose = GameObject.CreatePrimitive(PrimitiveType.Cube);
            Destroy(nose.GetComponent<Collider>());
            nose.transform.SetParent(player.transform, false);
            nose.transform.localPosition = new Vector3(0, 1.4f, 0.32f);
            nose.transform.localScale = new Vector3(0.25f, 0.15f, 0.2f);
            nose.GetComponent<Renderer>().material.color = new Color(0.85f, 0.68f, 0.2f);

            var stats = player.AddComponent<PlayerStats>();
            player.AddComponent<InteractionSensor>();
            var pc = player.AddComponent<PlayerController>();
            pc.respawnPoint = pos + Vector3.up * 0.5f;

            var cam = Camera.main;
            if (cam == null)
            {
                var camGo = new GameObject("Main Camera") { tag = "MainCamera" };
                cam = camGo.AddComponent<Camera>();
                camGo.AddComponent<AudioListener>();
            }
            cam.farClipPlane = 800f;
            var tpc = cam.gameObject.AddComponent<ThirdPersonCamera>();
            tpc.target = player.transform;
            pc.cameraTransform = cam.transform;

            player.SetActive(true);

            var hud = new GameObject("HUD").AddComponent<HudController>();
            hud.stats = stats;
            hud.sensor = player.GetComponent<InteractionSensor>();
            hud.controller = pc;
        }
    }
}
