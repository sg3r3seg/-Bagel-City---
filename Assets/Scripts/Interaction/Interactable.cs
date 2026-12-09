using UnityEngine;
using BagelCity.Economy;

namespace BagelCity.Interaction
{
    public abstract class Interactable : MonoBehaviour
    {
        public float maxDistance = 3f;
        public abstract string GetPrompt(PlayerStats player);
        public virtual bool CanInteract(PlayerStats player) => true;
        public abstract void Interact(PlayerStats player);
    }
}
