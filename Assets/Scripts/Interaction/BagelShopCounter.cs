using UnityEngine;
using BagelCity.Economy;

namespace BagelCity.Interaction
{
    /// <summary>First real shop: buy a bagel, spend cash, restore health.</summary>
    public class BagelShopCounter : Interactable
    {
        public int price = 5;
        public int healAmount = 15;

        public override string GetPrompt(PlayerStats p) => $"[E] Buy bagel - ${price}";

        public override void Interact(PlayerStats p)
        {
            if (p.Health >= p.MaxHealth) { p.Notify("You're not hungry."); return; }
            if (!p.TrySpend(price)) { p.Notify("Not enough cash."); return; }
            p.Heal(healAmount);
            p.Notify($"Bagel eaten: +{healAmount} HP, -${price}");
        }
    }
}
