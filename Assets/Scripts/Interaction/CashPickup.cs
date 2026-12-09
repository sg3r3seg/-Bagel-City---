using UnityEngine;
using BagelCity.Economy;

namespace BagelCity.Interaction
{
    /// <summary>Collectable cash. Spins, adds to wallet on E, respawns later.</summary>
    public class CashPickup : Interactable
    {
        public int amount = 50;
        public float respawnSeconds = 120f;
        float availableAt;
        Renderer[] renders;

        void Awake() => renders = GetComponentsInChildren<Renderer>();

        bool Available => Time.time >= availableAt;

        void Update()
        {
            transform.Rotate(0f, 90f * Time.deltaTime, 0f, Space.World);
            foreach (var r in renders) r.enabled = Available;
        }

        public override bool CanInteract(PlayerStats p) => Available;
        public override string GetPrompt(PlayerStats p) => Available ? $"[E] Pick up ${amount}" : "";

        public override void Interact(PlayerStats p)
        {
            p.AddCash(amount);
            p.Notify($"+${amount}");
            availableAt = Time.time + respawnSeconds;
        }
    }
}
