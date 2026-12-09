using UnityEngine;

namespace BagelCity.Core
{
    /// <summary>
    /// Single place that reads player input (legacy Input Manager, PC defaults).
    /// Phase 7 adds touch sources here so gameplay code never changes.
    /// </summary>
    public static class GameInput
    {
        public static Vector2 Move =>
            Vector2.ClampMagnitude(new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical")), 1f);

        public static Vector2 Look => new Vector2(Input.GetAxis("Mouse X"), Input.GetAxis("Mouse Y"));

        public static bool JumpPressed => Input.GetKeyDown(KeyCode.Space);
        public static bool SprintHeld => Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
        public static bool WalkHeld => Input.GetKey(KeyCode.LeftControl) || Input.GetKey(KeyCode.LeftAlt);
        public static bool InteractPressed => Input.GetKeyDown(KeyCode.E);
        public static bool VehicleKeyPressed => Input.GetKeyDown(KeyCode.F);
        public static bool PausePressed => Input.GetKeyDown(KeyCode.Escape);
    }
}
