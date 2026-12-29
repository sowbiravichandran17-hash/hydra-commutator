import { CONFIG } from "./config.js";

/**
 * Interactive confluent-canal commutator arrays.
 * Each array sits at a canal confluence junction and houses multiple
 * radial brush contacts that can be clicked to toggle between
 * ACTIVE (engaged & energized) and INACTIVE (retracted & unpowered) states.
 */
export class CommutatorArrayManager {
  constructor() {
    this.hovered = null; // { arrayId, contactId } | null
    this.arrays = this._createInitialArrays();
  }

  _createInitialArrays() {
    return [
      {
        id: "west",
        label: "W-CONFLUENCE",
        x: 0.24,
        y: 0.495,
        radius: 34,
        contacts: [
          { id: "w1", label: "N", angle: -Math.PI * 0.65, active: true, initial: true },
          { id: "w2", label: "W", angle: Math.PI, active: true, initial: true },
          { id: "w3", label: "S", angle: Math.PI * 0.65, active: false, initial: false },
        ],
      },
      {
        id: "center",
        label: "HUB-ARRAY",
        x: 0.50,
        y: 0.50,
        radius: 56,
        contacts: [
          { id: "c1", label: "N", angle: -Math.PI / 2, active: true, initial: true },
          { id: "c2", label: "E", angle: 0, active: false, initial: false },
          { id: "c3", label: "S", angle: Math.PI / 2, active: true, initial: true },
          { id: "c4", label: "W", angle: Math.PI, active: true, initial: true },
        ],
      },
      {
        id: "east",
        label: "E-CONFLUENCE",
        x: 0.76,
        y: 0.505,
        radius: 34,
        contacts: [
          { id: "e1", label: "N", angle: -Math.PI * 0.35, active: false, initial: false },
          { id: "e2", label: "E", angle: 0, active: true, initial: true },
          { id: "e3", label: "S", angle: Math.PI * 0.35, active: false, initial: false },
        ],
      },
    ];
  }

  reset() {
    for (const arr of this.arrays) {
      for (const c of arr.contacts) {
        c.active = c.initial;
      }
    }
    this.hovered = null;
  }

  getStats() {
    let active = 0;
    let total = 0;
    for (const arr of this.arrays) {
      for (const c of arr.contacts) {
        total += 1;
        if (c.active) active += 1;
      }
    }
    return { active, total };
  }

  _getContactPosition(arr, contact, width, height) {
    const cx = arr.x * width;
    const cy = arr.y * height;
    const armOffset = contact.active ? arr.radius : arr.radius + 13;
    return {
      cx,
      cy,
      px: cx + Math.cos(contact.angle) * armOffset,
      py: cy + Math.sin(contact.angle) * armOffset,
      anchorX: cx + Math.cos(contact.angle) * (arr.radius + 20),
      anchorY: cy + Math.sin(contact.angle) * (arr.radius + 20),
      hitRadius: 15,
    };
  }

  hitTest(x, y, width, height) {
    for (const arr of this.arrays) {
      for (const contact of arr.contacts) {
        const pos = this._getContactPosition(arr, contact, width, height);
        const dx = x - pos.px;
        const dy = y - pos.py;
        if (dx * dx + dy * dy <= pos.hitRadius * pos.hitRadius) {
          return { array: arr, contact };
        }
      }
    }
    return null;
  }

  handlePointerMove(x, y, width, height) {
    const hit = this.hitTest(x, y, width, height);
    this.hovered = hit ? { arrayId: hit.array.id, contactId: hit.contact.id } : null;
    return Boolean(hit);
  }

  handleClick(x, y, width, height) {
    const hit = this.hitTest(x, y, width, height);
    if (!hit) return false;
    hit.contact.active = !hit.contact.active;
    return true;
  }

  render(ctx, width, height, time) {
    for (const arr of this.arrays) {
      const cx = arr.x * width;
      const cy = arr.y * height;
      const activeCount = arr.contacts.filter((c) => c.active).length;
      const isEnergized = activeCount > 0;

      // Subtle energized aura on the confluence ring
      if (isEnergized) {
        const glow = ctx.createRadialGradient(cx, cy, arr.radius * 0.4, cx, cy, arr.radius + 22);
        glow.addColorStop(0, "rgba(52, 211, 153, 0.16)");
        glow.addColorStop(1, "rgba(52, 211, 153, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, arr.radius + 22, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer stone/iron housing ring
      ctx.strokeStyle = CONFIG.colors.stoneLight;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, arr.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner brass commutator slip-ring
      ctx.strokeStyle = isEnergized ? CONFIG.colors.brassLight : CONFIG.colors.brassDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, arr.radius - 6, 0, Math.PI * 2);
      ctx.stroke();

      // Animated energy pulse arc when energized
      if (isEnergized) {
        const startA = time * 1.4;
        ctx.strokeStyle = "rgba(56, 224, 240, 0.65)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, arr.radius - 6, startA, startA + Math.PI * 0.45);
        ctx.stroke();
      }

      // Render each brush contact
      for (const contact of arr.contacts) {
        const pos = this._getContactPosition(arr, contact, width, height);
        const isHovered =
          this.hovered &&
          this.hovered.arrayId === arr.id &&
          this.hovered.contactId === contact.id;

        // Mounting strut from outer anchor to brush contact
        ctx.strokeStyle = contact.active ? CONFIG.colors.brassLight : CONFIG.colors.ironDark;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pos.anchorX, pos.anchorY);
        ctx.lineTo(pos.px, pos.py);
        ctx.stroke();

        // Active glow ring
        if (contact.active) {
          ctx.fillStyle = "rgba(52, 211, 153, 0.28)";
          ctx.beginPath();
          ctx.arc(pos.px, pos.py, isHovered ? 15 : 13, 0, Math.PI * 2);
          ctx.fill();
        }

        // Contact switch pad
        ctx.fillStyle = contact.active ? "#34d399" : "#252f3a";
        ctx.strokeStyle = isHovered
          ? "#ffffff"
          : contact.active
          ? "#a7f3d0"
          : "#5b6a7a";
        ctx.lineWidth = isHovered ? 2.5 : 1.8;
        ctx.beginPath();
        ctx.arc(pos.px, pos.py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner contact label
        ctx.fillStyle = contact.active ? "#06231a" : "#9fb0c2";
        ctx.font = "bold 9px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(contact.label, pos.px, pos.py + 0.5);
      }

      // Small array label badge below the ring
      ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "rgba(7, 11, 18, 0.78)";
      const labelY = cy + arr.radius + 26;
      const text = `${arr.label} ${activeCount}/${arr.contacts.length}`;
      const padW = ctx.measureText(text).width + 10;
      ctx.fillRect(cx - padW / 2, labelY - 2, padW, 14);
      ctx.fillStyle = isEnergized ? "#a7f3d0" : "#8aa2bf";
      ctx.fillText(text, cx, labelY);
    }
  }
}
