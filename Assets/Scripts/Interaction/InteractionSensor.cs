using UnityEngine;
using BagelCity.Core;
using BagelCity.Economy;

namespace BagelCity.Interaction
{
    /// <summary>Finds the nearest Interactable around the player; E interacts.</summary>
    [RequireComponent(typeof(PlayerStats))]
    public class InteractionSensor : MonoBehaviour
    {
        public float searchRadius = 3f;
        public Interactable Current { get; private set; }
        public string CurrentPrompt { get; private set; } = "";

        PlayerStats stats;
        readonly Collider[] buffer = new Collider[24];

        void Awake() => stats = GetComponent<PlayerStats>();

        void Update()
        {
            Current = null;
            CurrentPrompt = "";
            float best = float.MaxValue;
            Vector3 p = transform.position + Vector3.up;
            int n = Physics.OverlapSphereNonAlloc(p, searchRadius, buffer, ~0, QueryTriggerInteraction.Collide);
            for (int i = 0; i < n; i++)
            {
                var it = buffer[i].GetComponentInParent<Interactable>();
                if (it == null) continue;
                float d = Vector3.Distance(p, buffer[i].ClosestPoint(p));
                if (d > it.maxDistance || d >= best) continue;
                best = d;
                Current = it;
            }

            if (Current == null) return;
            CurrentPrompt = Current.GetPrompt(stats);
            if (Cursor.lockState == CursorLockMode.Locked && GameInput.InteractPressed && Current.CanInteract(stats))
                Current.Interact(stats);
        }
    }
}
