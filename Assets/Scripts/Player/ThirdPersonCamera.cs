using UnityEngine;
using BagelCity.Core;

namespace BagelCity.Player
{
    /// <summary>Orbit camera with mouse look and wall collision. ESC frees the cursor, click recaptures it.</summary>
    public class ThirdPersonCamera : MonoBehaviour
    {
        public Transform target;
        public float distance = 5.5f;
        public float pivotHeight = 1.6f;
        public float sensitivity = 3f;
        public float minPitch = -15f;
        public float maxPitch = 65f;
        public float collisionRadius = 0.25f;

        float yaw;
        float pitch = 15f;

        void Start() => LockCursor(true);

        static void LockCursor(bool locked)
        {
            Cursor.lockState = locked ? CursorLockMode.Locked : CursorLockMode.None;
            Cursor.visible = !locked;
        }

        void LateUpdate()
        {
            if (target == null) return;

            if (GameInput.PausePressed) LockCursor(false);
            else if (Cursor.lockState != CursorLockMode.Locked && Input.GetMouseButtonDown(0)) LockCursor(true);

            if (Cursor.lockState == CursorLockMode.Locked)
            {
                Vector2 look = GameInput.Look * sensitivity;
                yaw += look.x;
                pitch = Mathf.Clamp(pitch - look.y, minPitch, maxPitch);
            }

            Quaternion rot = Quaternion.Euler(pitch, yaw, 0f);
            Vector3 pivot = target.position + Vector3.up * pivotHeight;
            Vector3 back = rot * Vector3.back;
            float dist = distance;

            var hits = Physics.SphereCastAll(pivot, collisionRadius, back, distance, ~0, QueryTriggerInteraction.Ignore);
            foreach (var h in hits)
            {
                if (h.collider.transform.IsChildOf(target)) continue;
                if (h.distance > 0f) dist = Mathf.Min(dist, h.distance);
            }

            transform.SetPositionAndRotation(pivot + back * Mathf.Max(0.6f, dist), rot);
        }
    }
}
