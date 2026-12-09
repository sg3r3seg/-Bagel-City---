using System;
using UnityEngine;

namespace BagelCity.Economy
{
    /// <summary>
    /// Health + wallet. Phase 1 holds the starting state ($2,500 cash).
    /// Phase 4 replaces cash handling with the full economy (bank, salaries, inventory).
    /// All money changes go through TrySpend/AddCash so they stay auditable.
    /// </summary>
    public class PlayerStats : MonoBehaviour
    {
        public const int StartingCash = 2500;

        [SerializeField] int maxHealth = 100;
        public int MaxHealth => maxHealth;
        public int Health { get; private set; }
        public int Cash { get; private set; } = StartingCash;
        public int Bank { get; private set; }

        public event Action Changed;
        public event Action<string> Message;

        void Awake() => Health = maxHealth;

        public bool TrySpend(int amount)
        {
            if (amount < 0 || Cash < amount) return false;
            Cash -= amount;
            Changed?.Invoke();
            return true;
        }

        public void AddCash(int amount)
        {
            if (amount <= 0) return;
            Cash += amount;
            Changed?.Invoke();
        }

        public void Heal(int amount)
        {
            Health = Mathf.Clamp(Health + amount, 0, maxHealth);
            Changed?.Invoke();
        }

        public void Damage(int amount)
        {
            Health = Mathf.Clamp(Health - amount, 0, maxHealth);
            Changed?.Invoke();
        }

        public void Notify(string text) => Message?.Invoke(text);
    }
}
