using UnityEngine;
using BagelCity.Core;

namespace BagelCity.Player
{
    /// <summary>Third-person walking / running / sprinting / jumping, camera-relative.</summary>
    [RequireComponent(typeof(CharacterController))]
    public class PlayerController : MonoBehaviour
    {
        [Header("Speeds (m/s)")]
        public float walkSpeed = 2.2f;
        public float runSpeed = 5.0f;
        public float sprintSpeed = 8.0f;

        [Header("Jump / gravity")]
        public float jumpHeight = 1.1f;
        public float gravity = -22f;

        [Header("Misc")]
        public float turnSmoothTime = 0.08f;
        public float killPlaneY = -30f;

        public Transform cameraTransform;
        public Vector3 respawnPoint;
        public float CurrentSpeed { get; private set; }

        CharacterController cc;
        float verticalVelocity;
        float turnVelocity;

        void Awake() => cc = GetComponent<CharacterController>();

        void Update()
        {
            bool controlsActive = Cursor.lockState == CursorLockMode.Locked;
            Vector2 input = controlsActive ? GameInput.Move : Vector2.zero;

            float yaw = cameraTransform != null ? cameraTransform.eulerAngles.y : 0f;
            Vector3 dir = Quaternion.Euler(0f, yaw, 0f) * new Vector3(input.x, 0f, input.y);

            float speed = GameInput.WalkHeld ? walkSpeed : (GameInput.SprintHeld ? sprintSpeed : runSpeed);
            Vector3 horizontal = dir * speed;

            if (dir.sqrMagnitude > 0.0001f)
            {
                float target = Mathf.Atan2(dir.x, dir.z) * Mathf.Rad2Deg;
                float angle = Mathf.SmoothDampAngle(transform.eulerAngles.y, target, ref turnVelocity, turnSmoothTime);
                transform.rotation = Quaternion.Euler(0f, angle, 0f);
            }

            if (cc.isGrounded && verticalVelocity < 0f) verticalVelocity = -2f;
            if (controlsActive && cc.isGrounded && GameInput.JumpPressed)
                verticalVelocity = Mathf.Sqrt(jumpHeight * -2f * gravity);
            verticalVelocity += gravity * Time.deltaTime;

            cc.Move((horizontal + Vector3.up * verticalVelocity) * Time.deltaTime);
            CurrentSpeed = horizontal.magnitude;

            if (transform.position.y < killPlaneY) Respawn();
        }

        public void Respawn()
        {
            cc.enabled = false;
            transform.position = respawnPoint;
            cc.enabled = true;
            verticalVelocity = 0f;
        }
    }
}
