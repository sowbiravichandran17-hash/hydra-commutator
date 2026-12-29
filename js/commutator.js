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
    this.selected = { arrayIndex: 0, contactIndex: 0 };
    this.pulses = []; // expanding click-feedback rings
    this.floats = []; // rising ON/OFF feedback labels
    this.empWaves = []; // expanding EMP shockwave rings
    this.lastUsed = null; // { arrayId, contactId }
    this.empInterval = 22; // Calm beginner-friendly EMP cadence
    this.empWarningLead = 3;
    this.empLockDuration = 3;
    this.empTimer = this.empInterval;
    this.arrays = this._createInitialArrays();
    this.pathways = this._createPathways();
    this.dcStatus = {
      continuous: false,
      currentAmps: 0,
      totalR: Infinity,
      voltage: 12,
      statusLabel: "OPEN",
      activePaths: 0,
      totalPaths: this.pathways.length,
    };
    this.recomputePathways(false);
  }

  _createPathways() {
    return [
      // West confluence -> Central Hub (only the straight channel is silted for Level 1)
      { from: ["west", "w1"], to: ["center", "c1"], via: [[0.35, 0.30]], active: false, blocked: false, flash: 0 },
      { from: ["west", "w2"], to: ["center", "c4"], via: [], active: false, blocked: true, flash: 0 },
      { from: ["west", "w3"], to: ["center", "c3"], via: [[0.35, 0.70]], active: false, blocked: false, flash: 0 },

      // Central Hub -> East confluence (all open in beginner Level 1)
      { from: ["center", "c1"], to: ["east", "e1"], via: [[0.65, 0.30]], active: false, blocked: false, flash: 0 },
      { from: ["center", "c2"], to: ["east", "e2"], via: [], active: false, blocked: false, flash: 0 },
      { from: ["center", "c3"], to: ["east", "e3"], via: [[0.65, 0.70]], active: false, blocked: false, flash: 0 },
    ];
  }

  recomputePathways(emitFlash = true) {
    let activated = 0;
    let deactivated = 0;
    let activePaths = 0;

    for (const path of this.pathways) {
      const start = this._findContact(path.from[0], path.from[1]);
      const end = this._findContact(path.to[0], path.to[1]);
      const nextActive = Boolean(
        !path.blocked && start && end && start.contact.active && end.contact.active
      );

      if (nextActive !== path.active) {
        if (nextActive) activated += 1;
        else deactivated += 1;
        if (emitFlash) path.flash = 1;
      }

      path.active = nextActive;
      if (nextActive) activePaths += 1;
    }

    this._calculateDirectCurrent(activePaths);

    return {
      activated,
      deactivated,
      activePaths,
      totalPaths: this.pathways.length,
      dcStatus: this.dcStatus,
    };
  }

  _calculateDirectCurrent(activePaths) {
    const voltage = 12; // 12V DC supply at West Confluence/Inflow
    const branchResistance = 2; // 2 Ohm per active pathway

    // BFS across active pathways from "west" -> "east"
    const adjacency = new Map();
    for (const path of this.pathways) {
      if (!path.active) continue;
      const a = path.from[0];
      const b = path.to[0];
      if (!adjacency.has(a)) adjacency.set(a, []);
      if (!adjacency.has(b)) adjacency.set(b, []);
      adjacency.get(a).push(b);
      adjacency.get(b).push(a);
    }

    const visited = new Set(["west"]);
    const queue = ["west"];
    while (queue.length > 0) {
      const node = queue.shift();
      const neighbors = adjacency.get(node) || [];
      for (const next of neighbors) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }

    const hasSplitLanes =
      this.arrays.some((a) => a.id === "north") &&
      this.arrays.some((a) => a.id === "south");

    const targets = hasSplitLanes
      ? [
          { id: "north", label: "N-LANE", active: visited.has("north") },
          { id: "south", label: "S-LANE", active: visited.has("south") },
        ]
      : [];

    const allTargetsActive = targets.every((t) => t.active);
    const continuous = visited.has("east") && allTargetsActive;
    const totalR = continuous
      ? Math.max(0.8, Number((branchResistance * 2 / Math.max(1, activePaths)).toFixed(2)))
      : Infinity;
    const currentAmps = continuous ? Number((voltage / totalR).toFixed(2)) : 0;

    // Mark each pathway as energized when part of a continuous source -> sink circuit
    for (const path of this.pathways) {
      path.energized = continuous && path.active;
    }

    this.dcStatus = {
      continuous,
      currentAmps,
      totalR,
      voltage,
      statusLabel: continuous ? "FLOWING" : "OPEN",
      activePaths,
      totalPaths: this.pathways.length,
      targets,
      eastReached: visited.has("east"),
    };
  }

  _findContact(arrayId, contactId) {
    const arr = this.arrays.find((a) => a.id === arrayId);
    if (!arr) return null;
    const contact = arr.contacts.find((c) => c.id === contactId);
    if (!contact) return null;
    return { arr, contact };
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
          { id: "w1", label: "N", angle: -Math.PI * 0.65, active: true, initial: true, pos: 1 },
          { id: "w2", label: "W", angle: Math.PI, active: true, initial: true, pos: 1 },
          { id: "w3", label: "S", angle: Math.PI * 0.65, active: false, initial: false, pos: 0 },
        ],
      },
      {
        id: "center",
        label: "HUB-ARRAY",
        x: 0.50,
        y: 0.50,
        radius: 56,
        contacts: [
          { id: "c1", label: "N", angle: -Math.PI / 2, active: true, initial: true, pos: 1 },
          { id: "c2", label: "E", angle: 0, active: false, initial: false, pos: 0 },
          { id: "c3", label: "S", angle: Math.PI / 2, active: true, initial: true, pos: 1 },
          { id: "c4", label: "W", angle: Math.PI, active: true, initial: true, pos: 1 },
        ],
      },
      {
        id: "east",
        label: "E-CONFLUENCE",
        x: 0.76,
        y: 0.505,
        radius: 34,
        contacts: [
          { id: "e1", label: "N", angle: -Math.PI * 0.35, active: false, initial: false, pos: 0 },
          { id: "e2", label: "E", angle: 0, active: true, initial: true, pos: 1 },
          { id: "e3", label: "S", angle: Math.PI * 0.35, active: false, initial: false, pos: 0 },
        ],
      },
    ];
  }

  _createAdvancedArrays() {
    return [
      {
        id: "west",
        label: "W-INFLOW",
        x: 0.17,
        y: 0.50,
        radius: 30,
        contacts: [
          { id: "w1", label: "N", angle: -Math.PI * 0.45, active: true, initial: true, pos: 1, lockedRemaining: 0 },
          { id: "w2", label: "S", angle: Math.PI * 0.45, active: false, initial: false, pos: 0, lockedRemaining: 0 },
        ],
      },
      {
        id: "north",
        label: "N-LANE",
        x: 0.40,
        y: 0.27,
        radius: 30,
        contacts: [
          { id: "n1", label: "W", angle: Math.PI * 0.85, active: false, initial: false, pos: 0, lockedRemaining: 0 },
          { id: "n2", label: "S", angle: Math.PI * 0.5, active: false, initial: false, pos: 0, lockedRemaining: 0 },
          { id: "n3", label: "E", angle: 0.2, active: true, initial: true, pos: 1, lockedRemaining: 0 },
        ],
      },
      {
        id: "south",
        label: "S-LANE",
        x: 0.40,
        y: 0.73,
        radius: 30,
        contacts: [
          { id: "s1", label: "W", angle: -Math.PI * 0.85, active: true, initial: true, pos: 1, lockedRemaining: 0 },
          { id: "s2", label: "N", angle: -Math.PI * 0.5, active: false, initial: false, pos: 0, lockedRemaining: 0 },
          { id: "s3", label: "E", angle: -0.2, active: false, initial: false, pos: 0, lockedRemaining: 0 },
        ],
      },
      {
        id: "center",
        label: "HUB-ARRAY",
        x: 0.62,
        y: 0.50,
        radius: 34,
        contacts: [
          { id: "c1", label: "N", angle: -Math.PI * 0.65, active: false, initial: false, pos: 0, lockedRemaining: 0 },
          { id: "c2", label: "S", angle: Math.PI * 0.65, active: false, initial: false, pos: 0, lockedRemaining: 0 },
          { id: "c3", label: "E", angle: 0, active: false, initial: false, pos: 0, lockedRemaining: 0 },
        ],
      },
      {
        id: "east",
        label: "E-OUTFLOW",
        x: 0.84,
        y: 0.50,
        radius: 30,
        contacts: [
          { id: "e1", label: "W", angle: Math.PI, active: false, initial: false, pos: 0, lockedRemaining: 0 },
          { id: "e2", label: "E", angle: 0, active: true, initial: true, pos: 1, lockedRemaining: 0 },
        ],
      },
    ];
  }

  _createAdvancedPathways() {
    return [
      // Split inflow: southern direct intake is silted/locked, so current enters via N-LANE
      { from: ["west", "w1"], to: ["north", "n1"], via: [[0.27, 0.31]], active: false, blocked: false, flash: 0 },
      { from: ["west", "w2"], to: ["south", "s1"], via: [[0.27, 0.69]], active: false, blocked: true, flash: 0 },
      // Cross-lane bridge tie (key route connecting N-LANE -> S-LANE)
      { from: ["north", "n2"], to: ["south", "s2"], via: [], active: false, blocked: false, flash: 0 },
      // Merge lanes into Central Hub (northern merge is silted/locked)
      { from: ["north", "n3"], to: ["center", "c1"], via: [[0.52, 0.31]], active: false, blocked: true, flash: 0 },
      { from: ["south", "s3"], to: ["center", "c2"], via: [[0.52, 0.69]], active: false, blocked: false, flash: 0 },
      // Hub to East Outflow
      { from: ["center", "c3"], to: ["east", "e1"], via: [], active: false, blocked: false, flash: 0 },
    ];
  }

  configureLevel(level) {
    const isLevel1 = level <= 1;
    // Level 2+ uses tighter EMP timing and longer temporary switch locks
    this.empInterval = isLevel1 ? 22 : 6;
    this.empWarningLead = isLevel1 ? 3 : 2;
    this.empLockDuration = isLevel1 ? 3 : 5;
    this.empTimer = this.empInterval;

    if (isLevel1) {
      this.arrays = this._createInitialArrays();
      this.pathways = this._createPathways();
    } else {
      this.arrays = this._createAdvancedArrays();
      this.pathways = this._createAdvancedPathways();
    }
    this.reset();
  }

  reset() {
    for (const arr of this.arrays) {
      for (const c of arr.contacts) {
        c.active = c.initial;
        c.pos = c.initial ? 1 : 0;
        c.lockedRemaining = 0;
      }
    }
    this.selected = { arrayIndex: 0, contactIndex: 0 };
    this.pulses = [];
    this.floats = [];
    this.empWaves = [];
    this.lastUsed = null;
    this.empTimer = this.empInterval;
    this.hovered = null;
    for (const p of this.pathways) {
      p.flash = 0;
    }
    this.recomputePathways(false);
  }

  _getFlatContacts() {
    const flat = [];
    for (let ai = 0; ai < this.arrays.length; ai += 1) {
      const arr = this.arrays[ai];
      for (let ci = 0; ci < arr.contacts.length; ci += 1) {
        flat.push({ ai, ci, arr, contact: arr.contacts[ci] });
      }
    }
    return flat;
  }

  selectStep(delta) {
    const flat = this._getFlatContacts();
    const cur = flat.findIndex(
      (item) => item.ai === this.selected.arrayIndex && item.ci === this.selected.contactIndex
    );
    const nextIdx = (cur + delta + flat.length) % flat.length;
    const next = flat[nextIdx];
    this.selected = { arrayIndex: next.ai, contactIndex: next.ci };
    return { array: next.arr, contact: next.contact };
  }

  selectArray(arrayIndex) {
    if (arrayIndex < 0 || arrayIndex >= this.arrays.length) return null;
    this.selected = { arrayIndex, contactIndex: 0 };
    const arr = this.arrays[arrayIndex];
    return { array: arr, contact: arr.contacts[0] };
  }

  flipSelected(width, height) {
    const arr = this.arrays[this.selected.arrayIndex];
    const contact = arr?.contacts[this.selected.contactIndex];
    if (!arr || !contact) return null;
    return this._toggleContact(arr, contact, width, height);
  }

  _toggleContact(arr, contact, width, height) {
    const pos = this._getContactPosition(arr, contact, width, height);
    if (contact.lockedRemaining > 0) {
      this.pulses.push({
        x: pos.px,
        y: pos.py,
        color: "232, 121, 249",
        age: 0,
        duration: 0.35,
      });
      this.floats.push({
        x: pos.px,
        y: pos.py - 12,
        text: "LOCKED",
        color: "#e879f9",
        age: 0,
        duration: 0.65,
      });
      return { array: arr, contact, blockedByEmp: true, pathDelta: null };
    }

    contact.active = !contact.active;
    this.lastUsed = { arrayId: arr.id, contactId: contact.id };
    const pathDelta = this.recomputePathways(true);
    this.pulses.push({
      x: pos.px,
      y: pos.py,
      color: contact.active ? "52, 211, 153" : "251, 191, 36",
      age: 0,
      duration: 0.4,
    });
    this.floats.push({
      x: pos.px,
      y: pos.py - 12,
      text: contact.active ? "ON" : "OFF",
      color: contact.active ? "#34d399" : "#fbbf24",
      age: 0,
      duration: 0.65,
    });
    return { array: arr, contact, blockedByEmp: false, pathDelta };
  }

  update(dt, width = 800, height = 600, onEmpEvent = null) {
    const speed = 9;
    for (const arr of this.arrays) {
      for (const c of arr.contacts) {
        const target = c.active ? 1 : 0;
        const diff = target - c.pos;
        if (Math.abs(diff) < 0.005) {
          c.pos = target;
        } else {
          c.pos += diff * Math.min(1, speed * dt);
        }

        if (c.lockedRemaining > 0) {
          c.lockedRemaining = Math.max(0, c.lockedRemaining - dt);
          if (c.lockedRemaining === 0 && onEmpEvent) {
            onEmpEvent(`UNLOCKED: ${arr.label} · ${c.label} ready`, true);
          }
        }
      }
    }

    // Periodic EMP countdown targeting the most recently used contact
    if (this.lastUsed) {
      const prevWarning = this.empTimer <= this.empWarningLead;
      this.empTimer -= dt;
      if (!prevWarning && this.empTimer <= this.empWarningLead && onEmpEvent) {
        const target = this._findContact(this.lastUsed.arrayId, this.lastUsed.contactId);
        if (target) {
          onEmpEvent(
            `EMP WARNING: ${target.arr.label} · ${target.contact.label} targeted`,
            false
          );
        }
      }
      if (this.empTimer <= 0) {
        this.empTimer = this.empInterval;
        const target = this._findContact(this.lastUsed.arrayId, this.lastUsed.contactId);
        if (target) {
          target.contact.lockedRemaining = this.empLockDuration;
          const pos = this._getContactPosition(target.arr, target.contact, width, height);
          this.empWaves.push({ x: pos.px, y: pos.py, age: 0, duration: 0.75 });
          if (onEmpEvent) {
            onEmpEvent(
              `EMP LOCK: ${target.arr.label} · ${target.contact.label} locked (${this.empLockDuration.toFixed(1)}s)`,
              false
            );
          }
        }
      }
    }

    for (let i = this.empWaves.length - 1; i >= 0; i -= 1) {
      this.empWaves[i].age += dt;
      if (this.empWaves[i].age >= this.empWaves[i].duration) {
        this.empWaves.splice(i, 1);
      }
    }

    for (let i = this.pulses.length - 1; i >= 0; i -= 1) {
      this.pulses[i].age += dt;
      if (this.pulses[i].age >= this.pulses[i].duration) {
        this.pulses.splice(i, 1);
      }
    }

    for (let i = this.floats.length - 1; i >= 0; i -= 1) {
      this.floats[i].age += dt;
      if (this.floats[i].age >= this.floats[i].duration) {
        this.floats.splice(i, 1);
      }
    }

    for (const path of this.pathways) {
      if (path.flash > 0) {
        path.flash = Math.max(0, path.flash - dt * 2.4);
      }
    }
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
    return { active, total, dcStatus: this.dcStatus };
  }

  _getContactPosition(arr, contact, width, height) {
    const cx = arr.x * width;
    const cy = arr.y * height;
    const onRadius = arr.radius;
    const offRadius = arr.radius + 16;
    const t = typeof contact.pos === "number" ? contact.pos : contact.active ? 1 : 0;
    const armOffset = offRadius + (onRadius - offRadius) * t;
    return {
      cx,
      cy,
      onX: cx + Math.cos(contact.angle) * onRadius,
      onY: cy + Math.sin(contact.angle) * onRadius,
      offX: cx + Math.cos(contact.angle) * offRadius,
      offY: cy + Math.sin(contact.angle) * offRadius,
      px: cx + Math.cos(contact.angle) * armOffset,
      py: cy + Math.sin(contact.angle) * armOffset,
      anchorX: cx + Math.cos(contact.angle) * (arr.radius + 26),
      anchorY: cy + Math.sin(contact.angle) * (arr.radius + 26),
      hitRadius: 16,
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
    if (!hit) return null;
    const ai = this.arrays.indexOf(hit.array);
    const ci = hit.array.contacts.indexOf(hit.contact);
    if (ai >= 0 && ci >= 0) {
      this.selected = { arrayIndex: ai, contactIndex: ci };
    }
    return this._toggleContact(hit.array, hit.contact, width, height);
  }

  render(ctx, width, height, time) {
    this._renderPathways(ctx, width, height, time);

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
      const arrayIndex = this.arrays.indexOf(arr);
      for (let ci = 0; ci < arr.contacts.length; ci += 1) {
        const contact = arr.contacts[ci];
        const pos = this._getContactPosition(arr, contact, width, height);
        const isHovered =
          this.hovered &&
          this.hovered.arrayId === arr.id &&
          this.hovered.contactId === contact.id;
        const isSelected =
          this.selected &&
          this.selected.arrayIndex === arrayIndex &&
          this.selected.contactIndex === ci;

        // Recessed track groove showing both ON (inner) and OFF (outer) positions
        ctx.strokeStyle = "rgba(7, 11, 18, 0.9)";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(pos.offX, pos.offY);
        ctx.lineTo(pos.onX, pos.onY);
        ctx.stroke();

        // Position stop pips (inner = engaged, outer = retracted)
        ctx.fillStyle = contact.active ? "#34d399" : "#3a4654";
        ctx.beginPath();
        ctx.arc(pos.onX, pos.onY, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = !contact.active ? "#fbbf24" : "#3a4654";
        ctx.beginPath();
        ctx.arc(pos.offX, pos.offY, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Mounting strut from outer anchor to brush contact
        ctx.strokeStyle = contact.active ? CONFIG.colors.brassLight : CONFIG.colors.ironDark;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pos.anchorX, pos.anchorY);
        ctx.lineTo(pos.px, pos.py);
        ctx.stroke();

        // Anchor status LED indicator
        ctx.fillStyle = contact.active ? "#34d399" : "#fbbf24";
        ctx.beginPath();
        ctx.arc(pos.anchorX, pos.anchorY, 3, 0, Math.PI * 2);
        ctx.fill();

        // Active glow ring
        if (contact.active) {
          ctx.fillStyle = "rgba(52, 211, 153, 0.28)";
          ctx.beginPath();
          ctx.arc(pos.px, pos.py, isHovered ? 15 : 13, 0, Math.PI * 2);
          ctx.fill();
        }

        // Keyboard/mouse selection ring
        if (isSelected) {
          const selR = 14 + Math.sin(time * 5) * 1.2;
          ctx.save();
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(pos.px, pos.py, selR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Contact switch pad
        const isEmpLocked = contact.lockedRemaining > 0;
        const isEmpTarget =
          this.lastUsed &&
          this.lastUsed.arrayId === arr.id &&
          this.lastUsed.contactId === contact.id &&
          this.empTimer <= this.empWarningLead;

        if (isEmpTarget && !isEmpLocked) {
          const warnR = 16 + Math.sin(time * 12) * 3;
          ctx.save();
          ctx.strokeStyle = "rgba(232, 121, 249, 0.85)";
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(pos.px, pos.py, warnR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (isEmpLocked) {
          ctx.save();
          ctx.fillStyle = "rgba(232, 121, 249, 0.28)";
          ctx.beginPath();
          ctx.arc(pos.px, pos.py, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.fillStyle = isEmpLocked ? "#4a1d4f" : contact.active ? "#34d399" : "#252f3a";
        ctx.strokeStyle = isEmpLocked
          ? "#e879f9"
          : isHovered
          ? "#ffffff"
          : contact.active
          ? "#a7f3d0"
          : "#fbbf24";
        ctx.lineWidth = isHovered || isEmpLocked ? 2.5 : 1.8;
        ctx.beginPath();
        ctx.arc(pos.px, pos.py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner contact label
        ctx.fillStyle = isEmpLocked ? "#f5d0fe" : contact.active ? "#06231a" : "#e2ecf8";
        ctx.font = "bold 9px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(isEmpLocked ? "!" : contact.label, pos.px, pos.py + 0.5);

        if (isEmpLocked) {
          ctx.font = "bold 7.5px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillStyle = "#e879f9";
          ctx.fillText(`${contact.lockedRemaining.toFixed(1)}s`, pos.px, pos.py + 16);
        }

        // Hover state tooltip showing exact switch position (ON / OFF)
        if (isHovered) {
          const stateText = contact.active ? "ON" : "OFF";
          const tipY = pos.py - 18;
          ctx.font = "bold 8px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillStyle = "rgba(7, 11, 18, 0.9)";
          ctx.fillRect(pos.px - 14, tipY - 6, 28, 12);
          ctx.fillStyle = contact.active ? "#34d399" : "#fbbf24";
          ctx.fillText(stateText, pos.px, tipY);
        }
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

      // Independent split-lane target indicator (Level 2+)
      if (this.dcStatus.targets && this.dcStatus.targets.length > 0) {
        const target = this.dcStatus.targets.find((t) => t.id === arr.id);
        if (target) {
          const tText = target.active ? `TARGET ${target.label}: ON` : `TARGET ${target.label}: OFF`;
          const ty = cy - arr.radius - 40;
          ctx.font = "bold 8px ui-monospace, SFMono-Regular, Menlo, monospace";
          const tw = ctx.measureText(tText).width + 12;
          ctx.fillStyle = "rgba(7, 11, 18, 0.88)";
          ctx.fillRect(cx - tw / 2, ty - 2, tw, 13);
          ctx.strokeStyle = target.active ? "#34d399" : "#fbbf24";
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - tw / 2, ty - 2, tw, 13);
          ctx.fillStyle = target.active ? "#34d399" : "#fbbf24";
          ctx.fillText(tText, cx, ty + 0.5);
        }
      }
    }

    // Expanding EMP shockwave rings
    for (const w of this.empWaves) {
      const progress = w.age / w.duration;
      const radius = 12 + progress * 90;
      const alpha = (1 - progress) * 0.8;
      ctx.save();
      ctx.strokeStyle = `rgba(232, 121, 249, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 3.5 * (1 - progress * 0.5);
      ctx.beginPath();
      ctx.arc(w.x, w.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Expanding click-feedback ripple rings
    for (const p of this.pulses) {
      const progress = p.age / p.duration;
      const radius = 10 + progress * 22;
      const alpha = (1 - progress) * 0.7;
      ctx.strokeStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Rising ON/OFF feedback labels
    ctx.font = "bold 9px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const f of this.floats) {
      const progress = f.age / f.duration;
      const alpha = Math.max(0, 1 - progress);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - progress * 18);
      ctx.restore();
    }
  }

  _renderPathways(ctx, width, height, time) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const path of this.pathways) {
      const start = this._findContact(path.from[0], path.from[1]);
      const end = this._findContact(path.to[0], path.to[1]);
      if (!start || !end) continue;

      const sPos = this._getContactPosition(start.arr, start.contact, width, height);
      const ePos = this._getContactPosition(end.arr, end.contact, width, height);
      const active = path.active;
      const flash = path.flash || 0;

      const trace = () => {
        ctx.beginPath();
        ctx.moveTo(sPos.px, sPos.py);
        for (const pt of path.via) {
          ctx.lineTo(pt[0] * width, pt[1] * height);
        }
        ctx.lineTo(ePos.px, ePos.py);
      };

      // Base physical conduit
      trace();
      ctx.strokeStyle = active ? "rgba(16, 62, 68, 0.9)" : "rgba(30, 39, 49, 0.75)";
      ctx.lineWidth = active ? 6 : 4;
      ctx.setLineDash([]);
      ctx.stroke();

      if (path.blocked) {
        // Silted/blocked pathway conduit
        trace();
        ctx.strokeStyle = "rgba(110, 88, 60, 0.55)";
        ctx.lineWidth = 4;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Draw silted floodgate lock at pathway midpoint
        const midX = path.via.length > 0 ? path.via[0][0] * width : (sPos.px + ePos.px) * 0.5;
        const midY = path.via.length > 0 ? path.via[0][1] * height : (sPos.py + ePos.py) * 0.5;
        this._renderFloodgateLock(ctx, midX, midY);
      } else if (active) {
        // Outer DC glow halo (brightens briefly on switch activation)
        trace();
        ctx.strokeStyle = `rgba(56, 224, 240, ${(0.28 + flash * 0.45).toFixed(3)})`;
        ctx.lineWidth = 10 + flash * 8;
        ctx.stroke();

        // Bright energized DC core line with soft canvas glow
        ctx.save();
        if (path.energized) {
          ctx.shadowColor = "#38e0f0";
          ctx.shadowBlur = 12 + flash * 10;
        }
        trace();
        ctx.strokeStyle = flash > 0.35 ? "#ecfeff" : "#5eead4";
        ctx.lineWidth = 2.6 + flash * 1.4;
        ctx.stroke();
        ctx.restore();

        // Animated direct-current flow pulses traveling along continuous circuits
        if (path.energized) {
          trace();
          ctx.strokeStyle = "#ecfeff";
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 22]);
          ctx.lineDashOffset = -time * (52 + this.dcStatus.currentAmps * 8);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else {
        // Inactive dashed wire line (brief amber flash when deactivated)
        if (flash > 0) {
          trace();
          ctx.strokeStyle = `rgba(251, 191, 36, ${(flash * 0.55).toFixed(3)})`;
          ctx.lineWidth = 4 + flash * 4;
          ctx.setLineDash([]);
          ctx.stroke();
        }
        trace();
        ctx.strokeStyle = "rgba(138, 162, 191, 0.3)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 7]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.restore();
  }

  _renderFloodgateLock(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    // Silt mound base
    ctx.fillStyle = "#5c4b36";
    ctx.strokeStyle = "#8a7254";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iron floodgate lock plate with X crossbar
    ctx.fillStyle = "#2b2f36";
    ctx.strokeStyle = "#c2784a";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-7, -7, 14, 14);
    ctx.strokeRect(-7, -7, 14, 14);

    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.lineTo(4, 4);
    ctx.moveTo(4, -4);
    ctx.lineTo(-4, 4);
    ctx.stroke();

    // Compact SILTED label badge
    ctx.font = "bold 7.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(7, 11, 18, 0.85)";
    ctx.fillRect(-19, 11, 38, 11);
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("LOCKED", 0, 12.5);

    ctx.restore();
  }
}
