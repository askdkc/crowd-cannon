// Recovered browser entry: loader, audio, UI, and fixed step loop.
import { $ as e, A as t, At as n, B as r, Bt as i, C as a, Ct as o, Dt as s, E as c, Et as l, F as u, Ft as d, G as f, H as p, Ht as m, I as h, It as g, J as ee, K as te, L as ne, Lt as re, M as ie, Mt as ae, N as oe, Nt as se, Ot as ce, P as le, Pt as ue, Q as de, R as fe, Rt as pe, S as me, St as he, Tt as _, U as ge, Vt as v, W as _e, X as ve, Y as y, Z as b, _ as ye, _t as be, a as xe, at as x, bt as Se, c as Ce, ct as we, d as Te, dt as Ee, et as De, f as Oe, ft as ke, g as S, gt as Ae, h as je, ht as Me, i as Ne, j as Pe, jt as Fe, k as Ie, kt as Le, l as Re, lt as ze, m as Be, mt as Ve, n as He, nt as C, o as Ue, ot as w, p as We, pt as Ge, q as Ke, r as qe, rt as T, s as Je, st as Ye, t as Xe, tt as Ze, ut as Qe, v as $e, vt as et, wt as tt, x as nt, xt as rt, y as it, yt as at, z as ot } from "./WorldLabels-D45QKlU7.js";
import { E, gt, O, RULES } from "./stage2-simulation.js";
import { vn } from "./stage2-renderer.js";
function _t(e) {
  let t = new Map(),
    n = new Map(),
    r = e.clone();
  return vt(e, r, function (e, r) {
    t.set(r, e), n.set(e, r);
  }), r.traverse(function (e) {
    if (!e.isSkinnedMesh) return;
    let r = e,
      i = t.get(e),
      a = i.skeleton.bones;
    r.skeleton = i.skeleton.clone(), r.bindMatrix.copy(i.bindMatrix), r.skeleton.bones = a.map(function (e) {
      return n.get(e);
    }), r.bind(r.skeleton, r.bindMatrix);
  }), r;
}
function vt(e, t, n) {
  n(e, t);
  for (let r = 0; r < e.children.length; r++) vt(e.children[r], t.children[r], n);
}
var yt = class extends ve {
  constructor(e) {
    super(e), this.dracoLoader = null, this.ktx2Loader = null, this.meshoptDecoder = null, this.pluginCallbacks = [], this.register(function (e) {
      return new wt(e);
    }), this.register(function (e) {
      return new Tt(e);
    }), this.register(function (e) {
      return new Et(e);
    }), this.register(function (e) {
      return new Ft(e);
    }), this.register(function (e) {
      return new It(e);
    }), this.register(function (e) {
      return new Lt(e);
    }), this.register(function (e) {
      return new Ot(e);
    }), this.register(function (e) {
      return new kt(e);
    }), this.register(function (e) {
      return new At(e);
    }), this.register(function (e) {
      return new jt(e);
    }), this.register(function (e) {
      return new Ct(e);
    }), this.register(function (e) {
      return new Mt(e);
    }), this.register(function (e) {
      return new Dt(e);
    }), this.register(function (e) {
      return new Pt(e);
    }), this.register(function (e) {
      return new Nt(e);
    }), this.register(function (e) {
      return new xt(e);
    }), this.register(function (e) {
      return new Rt(e, A.EXT_MESHOPT_COMPRESSION);
    }), this.register(function (e) {
      return new Rt(e, A.KHR_MESHOPT_COMPRESSION);
    }), this.register(function (e) {
      return new zt(e);
    });
  }
  load(e, t, n, r) {
    let i = this,
      a;
    if (this.resourcePath !== ``) a = this.resourcePath;else if (this.path !== ``) {
      let t = b.extractUrlBase(e);
      a = b.resolveURL(t, this.path);
    } else a = b.extractUrlBase(e);
    this.manager.itemStart(e);
    let o = function (t) {
        r ? r(t) : console.error(t), i.manager.itemError(e), i.manager.itemEnd(e);
      },
      s = new c(this.manager);
    s.setPriority(this.priority), s.setCache(this.cache), s.setPath(this.path), s.setResponseType(`arraybuffer`), s.setRequestHeader(this.requestHeader), s.setWithCredentials(this.withCredentials), s.load(e, function (n) {
      try {
        i.parse(n, a, function (n) {
          t(n), i.manager.itemEnd(e);
        }, o);
      } catch (e) {
        o(e);
      }
    }, n, o);
  }
  setDRACOLoader(e) {
    return this.dracoLoader = e, this;
  }
  setKTX2Loader(e) {
    return this.ktx2Loader = e, this;
  }
  setMeshoptDecoder(e) {
    return this.meshoptDecoder = e, this;
  }
  register(e) {
    return this.pluginCallbacks.indexOf(e) === -1 && this.pluginCallbacks.push(e), this;
  }
  unregister(e) {
    return this.pluginCallbacks.indexOf(e) !== -1 && this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e), 1), this;
  }
  parse(e, t, n, r) {
    let i,
      a = {},
      o = {},
      s = new TextDecoder();
    if (typeof e == `string`) i = JSON.parse(e);else if (e instanceof ArrayBuffer) {
      if (s.decode(new Uint8Array(e, 0, 4)) === Bt) {
        try {
          a[A.KHR_BINARY_GLTF] = new Ht(e);
        } catch (e) {
          r && r(e);
          return;
        }
        i = JSON.parse(a[A.KHR_BINARY_GLTF].content);
      } else i = JSON.parse(s.decode(e));
    } else i = e;
    if (i.asset === void 0 || i.asset.version[0] < 2) {
      r && r(Error(`THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported.`));
      return;
    }
    let c = new un(i, {
      path: t || this.resourcePath || ``,
      crossOrigin: this.crossOrigin,
      priority: this.priority,
      cache: this.cache,
      withCredentials: this.withCredentials,
      requestHeader: this.requestHeader,
      manager: this.manager,
      ktx2Loader: this.ktx2Loader,
      meshoptDecoder: this.meshoptDecoder
    });
    c.fileLoader.setRequestHeader(this.requestHeader);
    for (let e = 0; e < this.pluginCallbacks.length; e++) {
      let t = this.pluginCallbacks[e](c);
      t.name || console.error(`THREE.GLTFLoader: Invalid plugin found: missing name`), o[t.name] = t, a[t.name] = !0;
    }
    if (i.extensionsUsed) for (let e = 0; e < i.extensionsUsed.length; ++e) {
      let t = i.extensionsUsed[e],
        n = i.extensionsRequired || [];
      switch (t) {
        case A.KHR_MATERIALS_UNLIT:
          a[t] = new St();
          break;
        case A.KHR_DRACO_MESH_COMPRESSION:
          a[t] = new Ut(i, this.dracoLoader);
          break;
        case A.KHR_TEXTURE_TRANSFORM:
          a[t] = new Wt();
          break;
        case A.KHR_MESH_QUANTIZATION:
          a[t] = new Gt();
          break;
        default:
          n.indexOf(t) >= 0 && o[t] === void 0 && console.warn(`THREE.GLTFLoader: Unknown extension "` + t + `".`);
      }
    }
    c.setExtensions(a), c.setPlugins(o), c.parse(n, r);
  }
  parseAsync(e, t) {
    let n = this;
    return new Promise(function (r, i) {
      n.parse(e, t, r, i);
    });
  }
};
function bt() {
  let e = {};
  return {
    get: function (t) {
      return e[t];
    },
    add: function (t, n) {
      e[t] = n;
    },
    remove: function (t) {
      delete e[t];
    },
    removeAll: function () {
      e = {};
    }
  };
}
function k(e, t, n) {
  let r = e.json.materials[t];
  return r.extensions && r.extensions[n] ? r.extensions[n] : null;
}
var A = {
    KHR_BINARY_GLTF: `KHR_binary_glTF`,
    KHR_DRACO_MESH_COMPRESSION: `KHR_draco_mesh_compression`,
    KHR_LIGHTS_PUNCTUAL: `KHR_lights_punctual`,
    KHR_MATERIALS_CLEARCOAT: `KHR_materials_clearcoat`,
    KHR_MATERIALS_DIFFUSE_ROUGHNESS: `KHR_materials_diffuse_roughness`,
    KHR_MATERIALS_DISPERSION: `KHR_materials_dispersion`,
    KHR_MATERIALS_IOR: `KHR_materials_ior`,
    KHR_MATERIALS_SHEEN: `KHR_materials_sheen`,
    KHR_MATERIALS_SPECULAR: `KHR_materials_specular`,
    KHR_MATERIALS_TRANSMISSION: `KHR_materials_transmission`,
    KHR_MATERIALS_IRIDESCENCE: `KHR_materials_iridescence`,
    KHR_MATERIALS_ANISOTROPY: `KHR_materials_anisotropy`,
    KHR_MATERIALS_UNLIT: `KHR_materials_unlit`,
    KHR_MATERIALS_VOLUME: `KHR_materials_volume`,
    KHR_TEXTURE_BASISU: `KHR_texture_basisu`,
    KHR_TEXTURE_TRANSFORM: `KHR_texture_transform`,
    KHR_MESH_QUANTIZATION: `KHR_mesh_quantization`,
    KHR_MATERIALS_EMISSIVE_STRENGTH: `KHR_materials_emissive_strength`,
    EXT_MATERIALS_BUMP: `EXT_materials_bump`,
    EXT_TEXTURE_WEBP: `EXT_texture_webp`,
    EXT_TEXTURE_AVIF: `EXT_texture_avif`,
    EXT_MESHOPT_COMPRESSION: `EXT_meshopt_compression`,
    KHR_MESHOPT_COMPRESSION: `KHR_meshopt_compression`,
    EXT_MESH_GPU_INSTANCING: `EXT_mesh_gpu_instancing`
  },
  xt = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_LIGHTS_PUNCTUAL, this.cache = {
        refs: {},
        uses: {}
      };
    }
    _markDefs() {
      let e = this.parser,
        t = this.parser.json.nodes || [];
      for (let n = 0, r = t.length; n < r; n++) {
        let r = t[n];
        r.extensions && r.extensions[this.name] && r.extensions[this.name].light !== void 0 && e._addNodeRef(this.cache, r.extensions[this.name].light);
      }
    }
    _loadLight(e) {
      let t = this.parser,
        n = `light:` + e,
        r = t.cache.get(n);
      if (r) return r;
      let i = t.json,
        a = ((i.extensions && i.extensions[this.name] || {}).lights || [])[e],
        o,
        s = new S(0xffffff);
      a.color !== void 0 && s.setRGB(a.color[0], a.color[1], a.color[2], y);
      let c = a.range === void 0 ? 0 : a.range;
      switch (a.type) {
        case `directional`:
          o = new nt(s), o.target.position.set(0, 0, -1), o.add(o.target);
          break;
        case `point`:
          o = new be(s), o.distance = c;
          break;
        case `spot`:
          o = new ue(s), o.distance = c, a.spot = a.spot || {}, a.spot.innerConeAngle = a.spot.innerConeAngle === void 0 ? 0 : a.spot.innerConeAngle, a.spot.outerConeAngle = a.spot.outerConeAngle === void 0 ? Math.PI / 4 : a.spot.outerConeAngle, o.angle = a.spot.outerConeAngle, o.penumbra = 1 - a.spot.innerConeAngle / a.spot.outerConeAngle, o.target.position.set(0, 0, -1), o.add(o.target);
          break;
        default:
          throw Error(`THREE.GLTFLoader: Unexpected light type: ` + a.type);
      }
      return o.position.set(0, 0, 0), I(o, a), a.intensity !== void 0 && (o.intensity = a.intensity), o.name = t.createUniqueName(a.name || `light_` + e), r = Promise.resolve(o), t.cache.add(n, r), r;
    }
    getDependency(e, t) {
      if (e === `light`) return this._loadLight(t);
    }
    createNodeAttachment(e) {
      let t = this,
        n = this.parser,
        r = n.json.nodes[e],
        i = (r.extensions && r.extensions[this.name] || {}).light;
      return i === void 0 ? null : this._loadLight(i).then(function (e) {
        return n._getNodeRef(t.cache, i, e);
      });
    }
  },
  St = class {
    constructor() {
      this.name = A.KHR_MATERIALS_UNLIT;
    }
    getMaterialType() {
      return T;
    }
    extendParams(e, t, n) {
      let r = [];
      e.color = new S(1, 1, 1), e.opacity = 1;
      let i = t.pbrMetallicRoughness;
      if (i) {
        if (Array.isArray(i.baseColorFactor)) {
          let t = i.baseColorFactor;
          e.color.setRGB(t[0], t[1], t[2], y), e.opacity = t[3];
        }
        i.baseColorTexture !== void 0 && r.push(n.assignTexture(e, `map`, i.baseColorTexture, _));
      }
      return Promise.all(r);
    }
  },
  Ct = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_MATERIALS_EMISSIVE_STRENGTH;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      return n === null || n.emissiveStrength !== void 0 && (t.emissiveIntensity = n.emissiveStrength), Promise.resolve();
    }
  },
  wt = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_MATERIALS_CLEARCOAT;
    }
    getMaterialType(e) {
      return k(this.parser, e, this.name) === null ? null : x;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      if (n === null) return Promise.resolve();
      let r = [];
      if (n.clearcoatFactor !== void 0 && (t.clearcoat = n.clearcoatFactor), n.clearcoatTexture !== void 0 && r.push(this.parser.assignTexture(t, `clearcoatMap`, n.clearcoatTexture)), n.clearcoatRoughnessFactor !== void 0 && (t.clearcoatRoughness = n.clearcoatRoughnessFactor), n.clearcoatRoughnessTexture !== void 0 && r.push(this.parser.assignTexture(t, `clearcoatRoughnessMap`, n.clearcoatRoughnessTexture)), n.clearcoatNormalTexture !== void 0 && (r.push(this.parser.assignTexture(t, `clearcoatNormalMap`, n.clearcoatNormalTexture)), n.clearcoatNormalTexture.scale !== void 0)) {
        let e = n.clearcoatNormalTexture.scale;
        t.clearcoatNormalScale = new i(e, e);
      }
      return Promise.all(r);
    }
  },
  Tt = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_MATERIALS_DIFFUSE_ROUGHNESS;
    }
    getMaterialType(e) {
      return k(this.parser, e, this.name) === null ? null : x;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      if (n === null) return Promise.resolve();
      let r = [];
      return t.diffuseRoughness = n.diffuseRoughnessFactor === void 0 ? 0 : n.diffuseRoughnessFactor, n.diffuseRoughnessTexture !== void 0 && r.push(this.parser.assignTexture(t, `diffuseRoughnessMap`, n.diffuseRoughnessTexture)), Promise.all(r);
    }
  },
  Et = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_MATERIALS_DISPERSION;
    }
    getMaterialType(e) {
      return k(this.parser, e, this.name) === null ? null : x;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      return n === null || (t.dispersion = n.dispersion === void 0 ? 0 : n.dispersion), Promise.resolve();
    }
  },
  Dt = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_MATERIALS_IRIDESCENCE;
    }
    getMaterialType(e) {
      return k(this.parser, e, this.name) === null ? null : x;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      if (n === null) return Promise.resolve();
      let r = [];
      return n.iridescenceFactor !== void 0 && (t.iridescence = n.iridescenceFactor), n.iridescenceTexture !== void 0 && r.push(this.parser.assignTexture(t, `iridescenceMap`, n.iridescenceTexture)), n.iridescenceIor !== void 0 && (t.iridescenceIOR = n.iridescenceIor), n.iridescenceThicknessMinimum !== void 0 && (t.iridescenceThicknessMinimum = n.iridescenceThicknessMinimum), n.iridescenceThicknessMaximum !== void 0 && (t.iridescenceThicknessMaximum = n.iridescenceThicknessMaximum), n.iridescenceThicknessTexture !== void 0 && r.push(this.parser.assignTexture(t, `iridescenceThicknessMap`, n.iridescenceThicknessTexture)), Promise.all(r);
    }
  },
  Ot = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_MATERIALS_SHEEN;
    }
    getMaterialType(e) {
      return k(this.parser, e, this.name) === null ? null : x;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      if (n === null) return Promise.resolve();
      let r = [];
      if (t.sheenColor = new S(0, 0, 0), t.sheenRoughness = 0, t.sheen = 1, n.sheenColorFactor !== void 0) {
        let e = n.sheenColorFactor;
        t.sheenColor.setRGB(e[0], e[1], e[2], y);
      }
      return n.sheenRoughnessFactor !== void 0 && (t.sheenRoughness = n.sheenRoughnessFactor), n.sheenColorTexture !== void 0 && r.push(this.parser.assignTexture(t, `sheenColorMap`, n.sheenColorTexture, _)), n.sheenRoughnessTexture !== void 0 && r.push(this.parser.assignTexture(t, `sheenRoughnessMap`, n.sheenRoughnessTexture)), Promise.all(r);
    }
  },
  kt = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_MATERIALS_TRANSMISSION;
    }
    getMaterialType(e) {
      return k(this.parser, e, this.name) === null ? null : x;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      if (n === null) return Promise.resolve();
      let r = [];
      return n.transmissionFactor !== void 0 && (t.transmission = n.transmissionFactor), n.transmissionTexture !== void 0 && r.push(this.parser.assignTexture(t, `transmissionMap`, n.transmissionTexture)), Promise.all(r);
    }
  },
  At = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_MATERIALS_VOLUME;
    }
    getMaterialType(e) {
      return k(this.parser, e, this.name) === null ? null : x;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      if (n === null) return Promise.resolve();
      let r = [];
      t.thickness = n.thicknessFactor === void 0 ? 0 : n.thicknessFactor, n.thicknessTexture !== void 0 && r.push(this.parser.assignTexture(t, `thicknessMap`, n.thicknessTexture)), t.attenuationDistance = n.attenuationDistance || 1 / 0;
      let i = n.attenuationColor || [1, 1, 1];
      return t.attenuationColor = new S().setRGB(i[0], i[1], i[2], y), Promise.all(r);
    }
  },
  jt = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_MATERIALS_IOR;
    }
    getMaterialType(e) {
      return k(this.parser, e, this.name) === null ? null : x;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      return n === null || (t.ior = n.ior === void 0 ? 1.5 : n.ior, t.ior === 0 && (t.ior = 1e3)), Promise.resolve();
    }
  },
  Mt = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_MATERIALS_SPECULAR;
    }
    getMaterialType(e) {
      return k(this.parser, e, this.name) === null ? null : x;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      if (n === null) return Promise.resolve();
      let r = [];
      t.specularIntensity = n.specularFactor === void 0 ? 1 : n.specularFactor, n.specularTexture !== void 0 && r.push(this.parser.assignTexture(t, `specularIntensityMap`, n.specularTexture));
      let i = n.specularColorFactor || [1, 1, 1];
      return t.specularColor = new S().setRGB(i[0], i[1], i[2], y), n.specularColorTexture !== void 0 && r.push(this.parser.assignTexture(t, `specularColorMap`, n.specularColorTexture, _)), Promise.all(r);
    }
  },
  Nt = class {
    constructor(e) {
      this.parser = e, this.name = A.EXT_MATERIALS_BUMP;
    }
    getMaterialType(e) {
      return k(this.parser, e, this.name) === null ? null : x;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      if (n === null) return Promise.resolve();
      let r = [];
      return t.bumpScale = n.bumpFactor === void 0 ? 1 : n.bumpFactor, n.bumpTexture !== void 0 && r.push(this.parser.assignTexture(t, `bumpMap`, n.bumpTexture)), Promise.all(r);
    }
  },
  Pt = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_MATERIALS_ANISOTROPY;
    }
    getMaterialType(e) {
      return k(this.parser, e, this.name) === null ? null : x;
    }
    extendMaterialParams(e, t) {
      let n = k(this.parser, e, this.name);
      if (n === null) return Promise.resolve();
      let r = [];
      return n.anisotropyStrength !== void 0 && (t.anisotropy = n.anisotropyStrength), n.anisotropyRotation !== void 0 && (t.anisotropyRotation = n.anisotropyRotation), n.anisotropyTexture !== void 0 && r.push(this.parser.assignTexture(t, `anisotropyMap`, n.anisotropyTexture)), Promise.all(r);
    }
  },
  Ft = class {
    constructor(e) {
      this.parser = e, this.name = A.KHR_TEXTURE_BASISU;
    }
    loadTexture(e) {
      let t = this.parser,
        n = t.json,
        r = n.textures[e];
      if (!r.extensions || !r.extensions[this.name]) return null;
      let i = r.extensions[this.name],
        a = t.options.ktx2Loader;
      if (!a) {
        if (n.extensionsRequired && n.extensionsRequired.indexOf(this.name) >= 0) throw Error(`THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures`);
        return null;
      }
      return t.loadTextureImage(e, i.source, a);
    }
  },
  It = class {
    constructor(e) {
      this.parser = e, this.name = A.EXT_TEXTURE_WEBP;
    }
    loadTexture(e) {
      let t = this.name,
        n = this.parser,
        r = n.json,
        i = r.textures[e];
      if (!i.extensions || !i.extensions[t]) return null;
      let a = i.extensions[t],
        o = r.images[a.source],
        s = n.textureLoader;
      if (o.uri) {
        let e = n.options.manager.getHandler(o.uri);
        e !== null && (s = e);
      }
      return n.loadTextureImage(e, a.source, s);
    }
  },
  Lt = class {
    constructor(e) {
      this.parser = e, this.name = A.EXT_TEXTURE_AVIF;
    }
    loadTexture(e) {
      let t = this.name,
        n = this.parser,
        r = n.json,
        i = r.textures[e];
      if (!i.extensions || !i.extensions[t]) return null;
      let a = i.extensions[t],
        o = r.images[a.source],
        s = n.textureLoader;
      if (o.uri) {
        let e = n.options.manager.getHandler(o.uri);
        e !== null && (s = e);
      }
      return n.loadTextureImage(e, a.source, s);
    }
  },
  Rt = class {
    constructor(e, t) {
      this.name = t, this.parser = e;
    }
    loadBufferView(e) {
      let t = this.parser.json,
        n = t.bufferViews[e];
      if (n.extensions && n.extensions[this.name]) {
        let e = n.extensions[this.name],
          r = this.parser.getDependency(`buffer`, e.buffer),
          i = this.parser.options.meshoptDecoder;
        if (!i || !i.supported) {
          if (t.extensionsRequired && t.extensionsRequired.indexOf(this.name) >= 0) throw Error(`THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files`);
          return null;
        }
        return r.then(function (t) {
          let n = e.byteOffset || 0,
            r = e.byteLength || 0,
            a = e.count,
            o = e.byteStride,
            s = new Uint8Array(t, n, r);
          return i.decodeGltfBufferAsync ? i.decodeGltfBufferAsync(a, o, s, e.mode, e.filter).then(function (e) {
            return e.buffer;
          }) : i.ready.then(function () {
            let t = new ArrayBuffer(a * o);
            return i.decodeGltfBuffer(new Uint8Array(t), a, o, s, e.mode, e.filter), t;
          });
        });
      }
      return null;
    }
  },
  zt = class {
    constructor(e) {
      this.name = A.EXT_MESH_GPU_INSTANCING, this.parser = e;
    }
    createNodeMesh(e) {
      let t = this.parser.json,
        n = t.nodes[e];
      if (!n.extensions || !n.extensions[this.name] || n.mesh === void 0) return null;
      let r = t.meshes[n.mesh];
      for (let e of r.primitives) if (e.mode !== M.TRIANGLES && e.mode !== M.TRIANGLE_STRIP && e.mode !== M.TRIANGLE_FAN && e.mode !== void 0) return null;
      let i = n.extensions[this.name].attributes,
        a = [],
        o = {};
      for (let e in i) a.push(this.parser.getDependency(`accessor`, i[e]).then(t => (o[e] = t, o[e])));
      return a.length < 1 ? null : (a.push(this.parser.createNodeMesh(e)), Promise.all(a).then(e => {
        let t = e.pop(),
          n = t.isGroup ? t.children : [t],
          r = e[0].count,
          i = [];
        for (let e of n) {
          let t = new Ze(),
            n = new v(),
            a = new rt(),
            s = new v(1, 1, 1),
            c = new u(e.geometry, e.material, r);
          for (let e = 0; e < r; e++) o.TRANSLATION && n.fromBufferAttribute(o.TRANSLATION, e), o.ROTATION && a.fromBufferAttribute(o.ROTATION, e), o.SCALE && s.fromBufferAttribute(o.SCALE, e), c.setMatrixAt(e, t.compose(n, a, s));
          let l = null;
          for (let e in o) if (e === `_COLOR_0`) {
            let t = o[e];
            c.instanceColor = new le(t.array, t.itemSize, t.normalized);
          } else if (e !== `TRANSLATION` && e !== `ROTATION` && e !== `SCALE`) {
            if (l === null) {
              let e = c.geometry;
              l = new Oe(), l.name = e.name;
              for (let t in e.attributes) l.setAttribute(t, e.attributes[t]);
              for (let t in e.morphAttributes) l.morphAttributes[t] = e.morphAttributes[t];
              e.index !== null && l.setIndex(e.index), l.morphTargetsRelative = e.morphTargetsRelative;
              for (let t of e.groups) l.addGroup(t.start, t.count, t.materialIndex);
              e.boundingBox !== null && (l.boundingBox = e.boundingBox.clone()), e.boundingSphere !== null && (l.boundingSphere = e.boundingSphere.clone()), l.drawRange.start = e.drawRange.start, l.drawRange.count = e.drawRange.count, l.userData = Object.assign({}, e.userData), c.geometry = l;
            }
            let t = o[e];
            l.setAttribute(e, new le(t.array, t.itemSize, t.normalized));
          }
          ke.prototype.copy.call(c, e), this.parser.assignFinalMaterial(c), i.push(c);
        }
        return t.isGroup ? (t.clear(), t.add(...i), t) : i[0];
      }));
    }
  },
  Bt = `glTF`,
  j = 12,
  Vt = {
    JSON: 0x4e4f534a,
    BIN: 5130562
  },
  Ht = class {
    constructor(e) {
      this.name = A.KHR_BINARY_GLTF, this.content = null, this.body = null;
      let t = new DataView(e, 0, j),
        n = new TextDecoder();
      if (this.header = {
        magic: n.decode(new Uint8Array(e.slice(0, 4))),
        version: t.getUint32(4, !0),
        length: t.getUint32(8, !0)
      }, this.header.magic !== Bt) throw Error(`THREE.GLTFLoader: Unsupported glTF-Binary header.`);
      if (this.header.version < 2) throw Error(`THREE.GLTFLoader: Legacy binary file detected.`);
      let r = this.header.length - j,
        i = new DataView(e, j),
        a = 0;
      for (; a < r;) {
        let t = i.getUint32(a, !0);
        a += 4;
        let r = i.getUint32(a, !0);
        if (a += 4, r === Vt.JSON) {
          let r = new Uint8Array(e, j + a, t);
          this.content = n.decode(r);
        } else if (r === Vt.BIN) {
          let n = j + a;
          this.body = e.slice(n, n + t);
        }
        a += t;
      }
      if (this.content === null) throw Error(`THREE.GLTFLoader: JSON content not found.`);
    }
  },
  Ut = class {
    constructor(e, t) {
      if (!t) throw Error(`THREE.GLTFLoader: No DRACOLoader instance provided.`);
      this.name = A.KHR_DRACO_MESH_COMPRESSION, this.json = e, this.dracoLoader = t, this.dracoLoader.preload();
    }
    decodePrimitive(e, t) {
      let n = this.json,
        r = this.dracoLoader,
        i = e.extensions[this.name].bufferView,
        a = e.extensions[this.name].attributes,
        o = {},
        s = {},
        c = {};
      for (let e in a) {
        let t = Qt[e] || e.toLowerCase();
        o[t] = a[e];
      }
      for (let t in e.attributes) {
        let r = Qt[t] || t.toLowerCase();
        if (a[t] !== void 0) {
          let i = n.accessors[e.attributes[t]];
          c[r] = N[i.componentType].name, s[r] = i.normalized === !0;
        }
      }
      return t.getDependency(`bufferView`, i).then(function (e) {
        return new Promise(function (t, n) {
          r.decodeDracoFile(e, function (e) {
            for (let t in e.attributes) {
              let n = e.attributes[t],
                r = s[t];
              r !== void 0 && (n.normalized = r);
            }
            t(e);
          }, o, c, y, n);
        });
      });
    }
  },
  Wt = class {
    constructor() {
      this.name = A.KHR_TEXTURE_TRANSFORM;
    }
    extendTexture(e, t) {
      if ((t.texCoord === void 0 || t.texCoord === e.channel) && t.offset === void 0 && t.rotation === void 0 && t.scale === void 0) return e;
      if (e = e.clone(), t.texCoord !== void 0 && (e.channel = t.texCoord), t.offset !== void 0 && e.offset.fromArray(t.offset), t.rotation !== void 0 && (e.rotation = t.rotation), t.scale !== void 0 && e.repeat.fromArray(t.scale), t.rotation !== void 0) {
        let t = Math.cos(e.rotation),
          n = Math.sin(e.rotation);
        e.matrix.set(e.repeat.x * t, e.repeat.y * n, e.offset.x, -e.repeat.x * n, e.repeat.y * t, e.offset.y, 0, 0, 1), e.matrixAutoUpdate = !1;
      }
      return e.needsUpdate = !0, e;
    }
  },
  Gt = class {
    constructor() {
      this.name = A.KHR_MESH_QUANTIZATION;
    }
  },
  Kt = class extends fe {
    constructor(e, t, n, r) {
      super(e, t, n, r);
    }
    copySampleValue_(e) {
      let t = this.resultBuffer,
        n = this.sampleValues,
        r = this.valueSize,
        i = e * r * 3 + r;
      for (let e = 0; e !== r; e++) t[e] = n[i + e];
      return t;
    }
    interpolate_(e, t, n, r) {
      let i = this.resultBuffer,
        a = this.sampleValues,
        o = this.valueSize,
        s = o * 2,
        c = o * 3,
        l = r - t,
        u = (n - t) / l,
        d = u * u,
        f = d * u,
        p = e * c,
        m = p - c,
        h = -2 * f + 3 * d,
        g = f - d,
        ee = 1 - h,
        te = g - d + u;
      for (let e = 0; e !== o; e++) {
        let t = a[m + e + o],
          n = a[m + e + s] * l,
          r = a[p + e + o],
          c = a[p + e] * l;
        i[e] = ee * t + te * n + h * r + g * c;
      }
      return i;
    }
  },
  qt = new rt(),
  Jt = class extends Kt {
    interpolate_(e, t, n, r) {
      let i = super.interpolate_(e, t, n, r);
      return qt.fromArray(i).normalize().toArray(i), i;
    }
  },
  M = {
    FLOAT: 5126,
    FLOAT_MAT3: 35675,
    FLOAT_MAT4: 35676,
    FLOAT_VEC2: 35664,
    FLOAT_VEC3: 35665,
    FLOAT_VEC4: 35666,
    LINEAR: 9729,
    REPEAT: 10497,
    SAMPLER_2D: 35678,
    POINTS: 0,
    LINES: 1,
    LINE_LOOP: 2,
    LINE_STRIP: 3,
    TRIANGLES: 4,
    TRIANGLE_STRIP: 5,
    TRIANGLE_FAN: 6,
    UNSIGNED_BYTE: 5121,
    UNSIGNED_SHORT: 5123
  },
  N = {
    5120: Int8Array,
    5121: Uint8Array,
    5122: Int16Array,
    5123: Uint16Array,
    5125: Uint32Array,
    5126: Float32Array
  },
  Yt = {
    9728: we,
    9729: te,
    9984: Qe,
    9985: ee,
    9986: ze,
    9987: Ke
  },
  Xt = {
    33071: je,
    33648: Ye,
    10497: o
  },
  Zt = {
    SCALAR: 1,
    VEC2: 2,
    VEC3: 3,
    VEC4: 4,
    MAT2: 4,
    MAT3: 9,
    MAT4: 16
  },
  Qt = {
    POSITION: `position`,
    NORMAL: `normal`,
    TANGENT: `tangent`,
    TEXCOORD_0: `uv`,
    TEXCOORD_1: `uv1`,
    TEXCOORD_2: `uv2`,
    TEXCOORD_3: `uv3`,
    COLOR_0: `color`,
    WEIGHTS_0: `skinWeight`,
    JOINTS_0: `skinIndex`
  },
  P = {
    scale: `scale`,
    translation: `position`,
    rotation: `quaternion`,
    weights: `morphTargetInfluences`
  },
  $t = {
    CUBICSPLINE: void 0,
    LINEAR: r,
    STEP: ot
  },
  en = {
    OPAQUE: `OPAQUE`,
    MASK: `MASK`,
    BLEND: `BLEND`
  };
function tn(e) {
  return e.DefaultMaterial === void 0 && (e.DefaultMaterial = new w({
    color: 0xffffff,
    emissive: 0,
    metalness: 1,
    roughness: 1,
    transparent: !1,
    depthTest: !0,
    side: 0
  })), e.DefaultMaterial;
}
function F(e, t, n) {
  for (let r in n.extensions) e[r] === void 0 && (t.userData.gltfExtensions = t.userData.gltfExtensions || {}, t.userData.gltfExtensions[r] = n.extensions[r]);
}
function I(e, t) {
  t.extras !== void 0 && (typeof t.extras == `object` ? Object.assign(e.userData, t.extras) : console.warn(`THREE.GLTFLoader: Ignoring primitive type .extras, ` + t.extras));
}
function nn(e, t, n) {
  let r = !1,
    i = !1,
    a = !1;
  for (let e = 0, n = t.length; e < n; e++) {
    let n = t[e];
    if (n.POSITION !== void 0 && (r = !0), n.NORMAL !== void 0 && (i = !0), n.COLOR_0 !== void 0 && (a = !0), r && i && a) break;
  }
  if (!r && !i && !a) return Promise.resolve(e);
  let o = [],
    s = [],
    c = [];
  for (let l = 0, u = t.length; l < u; l++) {
    let u = t[l];
    if (r) {
      let t = u.POSITION === void 0 ? e.attributes.position : n.getDependency(`accessor`, u.POSITION);
      o.push(t);
    }
    if (i) {
      let t = u.NORMAL === void 0 ? e.attributes.normal : n.getDependency(`accessor`, u.NORMAL);
      s.push(t);
    }
    if (a) {
      let t = u.COLOR_0 === void 0 ? e.attributes.color : n.getDependency(`accessor`, u.COLOR_0);
      c.push(t);
    }
  }
  return Promise.all([Promise.all(o), Promise.all(s), Promise.all(c)]).then(function (t) {
    let n = t[0],
      o = t[1],
      s = t[2];
    return r && (e.morphAttributes.position = n), i && (e.morphAttributes.normal = o), a && (e.morphAttributes.color = s), e.morphTargetsRelative = !0, e;
  });
}
function rn(e, t) {
  if (e.updateMorphTargets(), t.weights !== void 0) for (let n = 0, r = t.weights.length; n < r; n++) e.morphTargetInfluences[n] = t.weights[n];
  if (t.extras && Array.isArray(t.extras.targetNames)) {
    let n = t.extras.targetNames;
    if (e.morphTargetInfluences.length === n.length) {
      e.morphTargetDictionary = {};
      for (let t = 0, r = n.length; t < r; t++) e.morphTargetDictionary[n[t]] = t;
    } else console.warn(`THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.`);
  }
}
function an(e) {
  let t,
    n = e.extensions && e.extensions[A.KHR_DRACO_MESH_COMPRESSION];
  if (t = n ? `draco:` + n.bufferView + `:` + n.indices + `:` + on(n.attributes) : e.indices + `:` + on(e.attributes) + `:` + e.mode, e.targets !== void 0) for (let n = 0, r = e.targets.length; n < r; n++) t += `:` + on(e.targets[n]);
  return t;
}
function on(e) {
  let t = ``,
    n = Object.keys(e).sort();
  for (let r = 0, i = n.length; r < i; r++) t += n[r] + `:` + e[n[r]] + `;`;
  return t;
}
function sn(e) {
  switch (e) {
    case Int8Array:
      return 1 / 127;
    case Uint8Array:
      return 1 / 255;
    case Int16Array:
      return 1 / 32767;
    case Uint16Array:
      return 1 / 65535;
    default:
      throw Error(`THREE.GLTFLoader: Unsupported normalized accessor component type.`);
  }
}
function cn(e) {
  return e.search(/\.jpe?g($|\?)/i) > 0 || e.search(/^data\:image\/jpeg/) === 0 ? `image/jpeg` : e.search(/\.webp($|\?)/i) > 0 || e.search(/^data\:image\/webp/) === 0 ? `image/webp` : e.search(/\.ktx2($|\?)/i) > 0 || e.search(/^data\:image\/ktx2/) === 0 ? `image/ktx2` : `image/png`;
}
var ln = new Ze(),
  un = class {
    constructor(e = {}, t = {}) {
      this.json = e, this.extensions = {}, this.plugins = {}, this.options = t, this.cache = new bt(), this.associations = new Map(), this.primitiveCache = {}, this.nodeCache = {}, this.meshCache = {
        refs: {},
        uses: {}
      }, this.cameraCache = {
        refs: {},
        uses: {}
      }, this.lightCache = {
        refs: {},
        uses: {}
      }, this.sourceCache = {}, this.textureCache = {}, this.nodeNamesUsed = {};
      let n = !1,
        r = -1,
        i = !1,
        a = -1;
      if (typeof navigator < `u` && navigator.userAgent !== void 0) {
        let e = navigator.userAgent;
        n = /^((?!chrome|android).)*safari/i.test(e) === !0;
        let t = e.match(/Version\/(\d+)/);
        r = n && t ? parseInt(t[1], 10) : -1, i = e.indexOf(`Firefox`) > -1, a = i ? e.match(/Firefox\/([0-9]+)\./)[1] : -1;
      }
      typeof createImageBitmap > `u` || n && r < 17 || i && a < 98 ? (this.textureLoader = new pe(this.options.manager), this.textureLoader.setPriority(this.options.priority), this.textureLoader.setCache(this.options.cache)) : (this.textureLoader = new oe(this.options.manager), this.textureLoader.setPriority(this.options.priority), this.textureLoader.setCache(this.options.cache)), this.textureLoader.setCrossOrigin(this.options.crossOrigin), this.textureLoader.setWithCredentials(this.options.withCredentials), this.textureLoader.setRequestHeader(this.options.requestHeader), this.fileLoader = new c(this.options.manager), this.fileLoader.setPriority(this.options.priority), this.fileLoader.setCache(this.options.cache), this.fileLoader.setResponseType(`arraybuffer`), (this.options.withCredentials || this.options.crossOrigin === `use-credentials`) && this.fileLoader.setWithCredentials(!0);
    }
    setExtensions(e) {
      this.extensions = e;
    }
    setPlugins(e) {
      this.plugins = e;
    }
    parse(e, t) {
      let n = this,
        r = this.json,
        i = this.extensions;
      this.cache.removeAll(), this.nodeCache = {}, this._invokeAll(function (e) {
        return e._markDefs && e._markDefs();
      }), Promise.all(this._invokeAll(function (e) {
        return e.beforeRoot && e.beforeRoot();
      })).then(function () {
        return Promise.all([n.getDependencies(`scene`), n.getDependencies(`animation`), n.getDependencies(`camera`)]);
      }).then(function (t) {
        let a = {
          scene: t[0][r.scene || 0],
          scenes: t[0],
          animations: t[1],
          cameras: t[2],
          asset: r.asset,
          parser: n,
          userData: {}
        };
        return F(i, a, r), I(a, r), Promise.all(n._invokeAll(function (e) {
          return e.afterRoot && e.afterRoot(a);
        })).then(function () {
          for (let e of a.scenes) e.updateMatrixWorld();
          e(a);
        });
      }).catch(t);
    }
    _markDefs() {
      let e = this.json.nodes || [],
        t = this.json.skins || [],
        n = this.json.meshes || [];
      for (let n = 0, r = t.length; n < r; n++) {
        let r = t[n].joints;
        for (let t = 0, n = r.length; t < n; t++) e[r[t]].isBone = !0;
      }
      for (let t = 0, r = e.length; t < r; t++) {
        let r = e[t];
        r.mesh !== void 0 && (this._addNodeRef(this.meshCache, r.mesh), r.skin !== void 0 && (n[r.mesh].isSkinnedMesh = !0)), r.camera !== void 0 && this._addNodeRef(this.cameraCache, r.camera);
      }
    }
    _addNodeRef(e, t) {
      t !== void 0 && (e.refs[t] === void 0 && (e.refs[t] = e.uses[t] = 0), e.refs[t]++);
    }
    _getNodeRef(e, t, n) {
      if (e.refs[t] <= 1) return n;
      let r = n.clone(),
        i = (e, t) => {
          let n = this.associations.get(e);
          n != null && this.associations.set(t, n);
          for (let [n, r] of e.children.entries()) i(r, t.children[n]);
        };
      return i(n, r), r.name += `_instance_` + e.uses[t]++, r;
    }
    _invokeOne(e) {
      let t = Object.values(this.plugins);
      t.push(this);
      for (let n = 0; n < t.length; n++) {
        let r = e(t[n]);
        if (r) return r;
      }
      return null;
    }
    _invokeAll(e) {
      let t = Object.values(this.plugins);
      t.unshift(this);
      let n = [];
      for (let r = 0; r < t.length; r++) {
        let i = e(t[r]);
        i && n.push(i);
      }
      return n;
    }
    getDependency(e, t) {
      let n = e + `:` + t,
        r = this.cache.get(n);
      if (!r) {
        switch (e) {
          case `scene`:
            r = this.loadScene(t);
            break;
          case `node`:
            r = this._invokeOne(function (e) {
              return e.loadNode && e.loadNode(t);
            });
            break;
          case `mesh`:
            r = this._invokeOne(function (e) {
              return e.loadMesh && e.loadMesh(t);
            });
            break;
          case `accessor`:
            r = this.loadAccessor(t);
            break;
          case `bufferView`:
            r = this._invokeOne(function (e) {
              return e.loadBufferView && e.loadBufferView(t);
            });
            break;
          case `buffer`:
            r = this.loadBuffer(t);
            break;
          case `material`:
            r = this._invokeOne(function (e) {
              return e.loadMaterial && e.loadMaterial(t);
            });
            break;
          case `texture`:
            r = this._invokeOne(function (e) {
              return e.loadTexture && e.loadTexture(t);
            });
            break;
          case `skin`:
            r = this.loadSkin(t);
            break;
          case `animation`:
            r = this._invokeOne(function (e) {
              return e.loadAnimation && e.loadAnimation(t);
            });
            break;
          case `camera`:
            r = this.loadCamera(t);
            break;
          default:
            if (r = this._invokeOne(function (n) {
              return n != this && n.getDependency && n.getDependency(e, t);
            }), !r) throw Error(`Unknown type: ` + e);
        }
        this.cache.add(n, r);
      }
      return r;
    }
    getDependencies(e) {
      let t = this.cache.get(e);
      if (!t) {
        let n = this,
          r = this.json[e + (e === `mesh` ? `es` : `s`)] || [];
        t = Promise.all(r.map(function (t, r) {
          return n.getDependency(e, r);
        })), this.cache.add(e, t);
      }
      return t;
    }
    loadBuffer(e) {
      let t = this.json.buffers[e],
        n = this.fileLoader;
      if (t.type && t.type !== `arraybuffer`) throw Error(`THREE.GLTFLoader: ` + t.type + ` buffer type is not supported.`);
      if (t.uri === void 0 && e === 0) return Promise.resolve(this.extensions[A.KHR_BINARY_GLTF].body);
      let r = this.options;
      return new Promise(function (e, i) {
        n.load(b.resolveURL(t.uri, r.path), e, void 0, function () {
          i(Error(`THREE.GLTFLoader: Failed to load buffer "` + t.uri + `".`));
        });
      });
    }
    loadBufferView(e) {
      let t = this.json.bufferViews[e];
      return this.getDependency(`buffer`, t.buffer).then(function (e) {
        let n = t.byteLength || 0,
          r = t.byteOffset || 0;
        return e.slice(r, r + n);
      });
    }
    loadAccessor(e) {
      let t = this,
        n = this.json,
        r = this.json.accessors[e];
      if (r.bufferView === void 0 && r.sparse === void 0) {
        let e = Zt[r.type],
          t = N[r.componentType],
          n = r.normalized === !0,
          i = new t(r.count * e);
        return Promise.resolve(new Te(i, e, n));
      }
      let i = [];
      return r.bufferView === void 0 ? i.push(null) : i.push(this.getDependency(`bufferView`, r.bufferView)), r.sparse !== void 0 && (i.push(this.getDependency(`bufferView`, r.sparse.indices.bufferView)), i.push(this.getDependency(`bufferView`, r.sparse.values.bufferView))), Promise.all(i).then(function (e) {
        let i = e[0],
          a = Zt[r.type],
          o = N[r.componentType],
          s = o.BYTES_PER_ELEMENT,
          c = s * a,
          l = r.byteOffset || 0,
          u = r.bufferView === void 0 ? void 0 : n.bufferViews[r.bufferView].byteStride,
          d = r.normalized === !0,
          f,
          p;
        if (u && u !== c) {
          let e = Math.floor(l / u),
            n = `InterleavedBuffer:` + r.bufferView + `:` + r.componentType + `:` + e + `:` + r.count,
            c = t.cache.get(n);
          c || (f = new o(i, e * u, r.count * u / s), c = new h(f, u / s), t.cache.add(n, c)), p = new ne(c, a, l % u / s, d);
        } else f = i === null ? new o(r.count * a) : new o(i, l, r.count * a), p = new Te(f, a, d);
        if (r.sparse !== void 0) {
          let t = Zt.SCALAR,
            n = N[r.sparse.indices.componentType],
            s = r.sparse.indices.byteOffset || 0,
            c = r.sparse.values.byteOffset || 0,
            l = new n(e[1], s, r.sparse.count * t),
            u = new o(e[2], c, r.sparse.count * a);
          i !== null && (p = new Te(p.array.slice(), p.itemSize, p.normalized)), p.normalized = !1;
          for (let e = 0, t = l.length; e < t; e++) {
            let t = l[e];
            if (p.setX(t, u[e * a]), a >= 2 && p.setY(t, u[e * a + 1]), a >= 3 && p.setZ(t, u[e * a + 2]), a >= 4 && p.setW(t, u[e * a + 3]), a >= 5) throw Error(`THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.`);
          }
          p.normalized = d;
        }
        return p;
      });
    }
    loadTexture(e) {
      let t = this.json,
        n = this.options,
        r = t.textures[e].source,
        i = t.images[r],
        a = this.textureLoader;
      if (i.uri) {
        let e = n.manager.getHandler(i.uri);
        e !== null && (a = e);
      }
      return this.loadTextureImage(e, r, a);
    }
    loadTextureImage(e, t, n) {
      let r = this,
        i = this.json,
        a = i.textures[e],
        o = i.images[t],
        s = (o.uri || o.bufferView) + `:` + a.sampler;
      if (this.textureCache[s]) return this.textureCache[s];
      let c = this.loadImageSource(t, n).then(function (t) {
        t.flipY = !1, t.name = a.name || o.name || ``, t.name === `` && typeof o.uri == `string` && o.uri.startsWith(`data:image/`) === !1 && (t.name = o.uri);
        let n = (i.samplers || {})[a.sampler] || {};
        return t.magFilter = Yt[n.magFilter] || 1006, t.minFilter = Yt[n.minFilter] || 1008, t.wrapS = Xt[n.wrapS] || 1e3, t.wrapT = Xt[n.wrapT] || 1e3, t.generateMipmaps = !t.isCompressedTexture && t.minFilter !== 1003 && t.minFilter !== 1006, r.associations.set(t, {
          textures: e
        }), t;
      }).catch(function () {
        return null;
      });
      return this.textureCache[s] = c, c;
    }
    loadImageSource(e, t) {
      let n = this,
        r = this.json,
        i = this.options;
      if (this.sourceCache[e] !== void 0) return this.sourceCache[e].then(e => e.clone());
      let a = r.images[e],
        o = self.URL || self.webkitURL,
        s = a.uri || ``,
        c = !1,
        l;
      if (t.isKTX2Loader === !0 && a.bufferView !== void 0) l = n.getDependency(`bufferView`, a.bufferView).then(function (e) {
        return new Promise(function (n, r) {
          t.parse(e, n, r);
        });
      });else {
        if (a.bufferView !== void 0) s = n.getDependency(`bufferView`, a.bufferView).then(function (e) {
          c = !0;
          let t = new Blob([e], {
            type: a.mimeType
          });
          return s = o.createObjectURL(t), s;
        });else if (a.uri === void 0) throw Error(`THREE.GLTFLoader: Image ` + e + ` is missing URI and bufferView`);
        l = Promise.resolve(s).then(function (e) {
          return new Promise(function (n, r) {
            let a = n;
            t.isImageBitmapLoader === !0 && (a = function (e) {
              let t = new re(e);
              t.needsUpdate = !0, n(t);
            }), t.load(b.resolveURL(e, i.path), a, void 0, r);
          });
        });
      }
      let u = l.then(function (e) {
        return c === !0 && o.revokeObjectURL(s), I(e, a), e.userData.mimeType = a.mimeType || cn(a.uri), e;
      }).catch(function (e) {
        throw console.error(`THREE.GLTFLoader: Couldn't load texture`, s), e;
      });
      return this.sourceCache[e] = u, u;
    }
    assignTexture(e, t, n, r) {
      let i = this;
      return this.getDependency(`texture`, n.index).then(function (a) {
        if (!a) return null;
        if (n.texCoord !== void 0 && n.texCoord > 0 && (a = a.clone(), a.channel = n.texCoord), i.extensions[A.KHR_TEXTURE_TRANSFORM]) {
          let e = n.extensions === void 0 ? void 0 : n.extensions[A.KHR_TEXTURE_TRANSFORM];
          if (e) {
            let t = i.associations.get(a);
            a = i.extensions[A.KHR_TEXTURE_TRANSFORM].extendTexture(a, e), i.associations.set(a, t);
          }
        }
        return r !== void 0 && (a.colorSpace = r), e[t] = a, a;
      });
    }
    assignFinalMaterial(t) {
      let n = t.geometry,
        r = t.material,
        i = n.attributes.tangent === void 0,
        a = n.attributes.color !== void 0,
        o = n.attributes.normal === void 0;
      if (t.isPoints) {
        let t = `PointsMaterial:` + r.uuid,
          n = this.cache.get(t);
        n || (n = new at(), e.prototype.copy.call(n, r), n.color.copy(r.color), n.map = r.map, n.sizeAttenuation = !1, this.cache.add(t, n)), r = n;
      } else if (t.isLine) {
        let t = `LineBasicMaterial:` + r.uuid,
          n = this.cache.get(t);
        n || (n = new ge(), e.prototype.copy.call(n, r), n.color.copy(r.color), n.map = r.map, this.cache.add(t, n)), r = n;
      }
      if (i || a || o) {
        let e = `ClonedMaterial:` + r.uuid + `:`;
        i && (e += `derivative-tangents:`), a && (e += `vertex-colors:`), o && (e += `flat-shading:`);
        let t = this.cache.get(e);
        t || (t = r.clone(), a && (t.vertexColors = !0), o && (t.flatShading = !0), i && (t.normalScale && (t.normalScale.y *= -1), t.clearcoatNormalScale && (t.clearcoatNormalScale.y *= -1)), this.cache.add(e, t), this.associations.set(t, this.associations.get(r))), r = t;
      }
      t.material = r;
    }
    getMaterialType() {
      return w;
    }
    loadMaterial(e) {
      let t = this,
        n = this.json,
        r = this.extensions,
        a = n.materials[e],
        o,
        s = {},
        c = a.extensions || {},
        l = [];
      if (c[A.KHR_MATERIALS_UNLIT]) {
        let e = r[A.KHR_MATERIALS_UNLIT];
        o = e.getMaterialType(), l.push(e.extendParams(s, a, t));
      } else {
        let n = a.pbrMetallicRoughness || {};
        if (s.color = new S(1, 1, 1), s.opacity = 1, Array.isArray(n.baseColorFactor)) {
          let e = n.baseColorFactor;
          s.color.setRGB(e[0], e[1], e[2], y), s.opacity = e[3];
        }
        n.baseColorTexture !== void 0 && l.push(t.assignTexture(s, `map`, n.baseColorTexture, _)), s.metalness = n.metallicFactor === void 0 ? 1 : n.metallicFactor, s.roughness = n.roughnessFactor === void 0 ? 1 : n.roughnessFactor, n.metallicRoughnessTexture !== void 0 && (l.push(t.assignTexture(s, `metalnessMap`, n.metallicRoughnessTexture)), l.push(t.assignTexture(s, `roughnessMap`, n.metallicRoughnessTexture))), o = this._invokeOne(function (t) {
          return t.getMaterialType && t.getMaterialType(e);
        }), l.push(Promise.all(this._invokeAll(function (t) {
          return t.extendMaterialParams && t.extendMaterialParams(e, s);
        })));
      }
      a.doubleSided === !0 && (s.side = 2);
      let u = a.alphaMode || en.OPAQUE;
      if (u === en.BLEND ? (s.transparent = !0, s.depthWrite = !1) : (s.transparent = !1, u === en.MASK && (s.alphaTest = a.alphaCutoff === void 0 ? .5 : a.alphaCutoff)), a.normalTexture !== void 0 && o !== T && (l.push(t.assignTexture(s, `normalMap`, a.normalTexture)), s.normalScale = new i(1, 1), a.normalTexture.scale !== void 0)) {
        let e = a.normalTexture.scale;
        s.normalScale.set(e, e);
      }
      if (a.occlusionTexture !== void 0 && o !== T && (l.push(t.assignTexture(s, `aoMap`, a.occlusionTexture)), a.occlusionTexture.strength !== void 0 && (s.aoMapIntensity = a.occlusionTexture.strength)), a.emissiveFactor !== void 0 && o !== T) {
        let e = a.emissiveFactor;
        s.emissive = new S().setRGB(e[0], e[1], e[2], y);
      }
      return a.emissiveTexture !== void 0 && o !== T && l.push(t.assignTexture(s, `emissiveMap`, a.emissiveTexture, _)), Promise.all(l).then(function () {
        let n = new o(s);
        return a.name && (n.name = a.name), I(n, a), t.associations.set(n, {
          materials: e
        }), a.extensions && F(r, n, a), n;
      });
    }
    createUniqueName(e) {
      let t = Se.sanitizeNodeName(e || ``);
      return t in this.nodeNamesUsed ? t + `_` + ++this.nodeNamesUsed[t] : (this.nodeNamesUsed[t] = 0, t);
    }
    loadGeometries(e) {
      let t = this,
        n = this.extensions,
        r = this.primitiveCache;
      function i(e) {
        return n[A.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(e, t).then(function (n) {
          return fn(n, e, t);
        });
      }
      let a = [];
      for (let n = 0, o = e.length; n < o; n++) {
        let o = e[n],
          s = an(o),
          c = r[s];
        if (c) a.push(c.promise);else {
          let e;
          e = o.extensions && o.extensions[A.KHR_DRACO_MESH_COMPRESSION] ? i(o) : fn(new Oe(), o, t), o.mode === M.TRIANGLE_STRIP ? e = e.then(e => Ne(e, 1)) : o.mode === M.TRIANGLE_FAN && (e = e.then(e => Ne(e, 2))), r[s] = {
            primitive: o,
            promise: e
          }, a.push(e);
        }
      }
      return Promise.all(a);
    }
    loadMesh(e) {
      let n = this,
        r = this.json,
        i = this.extensions,
        a = r.meshes[e],
        o = a.primitives,
        s = [];
      for (let e = 0, t = o.length; e < t; e++) {
        let t = o[e].material === void 0 ? tn(this.cache) : this.getDependency(`material`, o[e].material);
        s.push(t);
      }
      return s.push(n.loadGeometries(o)), Promise.all(s).then(async function (r) {
        let s = r.slice(0, r.length - 1),
          c = r[r.length - 1],
          l = [];
        for (let t = 0, r = c.length; t < r; t++) {
          let r = c[t],
            u = o[t],
            d,
            m = s[t];
          if (u.mode === M.TRIANGLES || u.mode === M.TRIANGLE_STRIP || u.mode === M.TRIANGLE_FAN || u.mode === void 0) {
            let e = a.isSkinnedMesh === !0,
              t = r.hasAttribute(`skinIndex`) && r.hasAttribute(`skinWeight`);
            e && t === !1 && console.warn(`THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled.`), d = e && t ? new Fe(r, m) : new C(r, m), d.isSkinnedMesh === !0 && d.normalizeSkinWeights();
          } else if (u.mode === M.LINES) d = new f(r, m);else if (u.mode === M.LINE_STRIP) d = new p(r, m);else if (u.mode === M.LINE_LOOP) d = new _e(r, m);else if (u.mode === M.POINTS) d = new et(r, m);else throw Error(`THREE.GLTFLoader: Primitive mode unsupported: ` + u.mode);
          Object.keys(d.geometry.morphAttributes).length > 0 && rn(d, a), d.name = n.createUniqueName(a.name || `mesh_` + e), I(d, a), u.extensions && F(i, d, u), n.assignFinalMaterial(d), l.push(d);
        }
        for (let t = 0, r = l.length; t < r; t++) n.associations.set(l[t], {
          meshes: e,
          primitives: t
        });
        if (l.length === 1) return a.extensions && F(i, l[0], a), l[0];
        let u = new t();
        a.extensions && F(i, u, a), n.associations.set(u, {
          meshes: e
        });
        for (let e = 0, t = l.length; e < t; e++) u.add(l[e]);
        return u;
      });
    }
    loadCamera(e) {
      let t,
        n = this.json.cameras[e],
        r = n[n.type];
      if (!r) console.warn(`THREE.GLTFLoader: Missing camera parameters.`);else return n.type === `perspective` ? t = new Me(De.radToDeg(r.yfov), r.aspectRatio || 1, r.znear || 1, r.zfar || 2e6) : n.type === `orthographic` && (t = new Ve(-r.xmag, r.xmag, r.ymag, -r.ymag, r.znear, r.zfar)), n.name && (t.name = this.createUniqueName(n.name)), I(t, n), Promise.resolve(t);
    }
    loadSkin(e) {
      let t = this.json.skins[e],
        r = [];
      for (let e = 0, n = t.joints.length; e < n; e++) r.push(this._loadNodeShallow(t.joints[e]));
      return t.inverseBindMatrices === void 0 ? r.push(null) : r.push(this.getDependency(`accessor`, t.inverseBindMatrices)), Promise.all(r).then(function (e) {
        let r = e.pop(),
          i = e,
          a = [],
          o = [];
        for (let e = 0, n = i.length; e < n; e++) {
          let n = i[e];
          if (n) {
            a.push(n);
            let t = new Ze();
            r !== null && t.fromArray(r.array, e * 16), o.push(t);
          } else console.warn(`THREE.GLTFLoader: Joint "%s" could not be found.`, t.joints[e]);
        }
        return new n(a, o);
      });
    }
    loadAnimation(e) {
      let t = this.json,
        n = this,
        r = t.animations[e],
        i = r.name ? r.name : `animation_` + e,
        a = [],
        o = [],
        s = [],
        c = [],
        l = [];
      for (let e = 0, t = r.channels.length; e < t; e++) {
        let t = r.channels[e],
          n = r.samplers[t.sampler],
          i = t.target,
          u = i.node,
          d = r.parameters === void 0 ? n.input : r.parameters[n.input],
          f = r.parameters === void 0 ? n.output : r.parameters[n.output];
        i.node !== void 0 && (a.push(this.getDependency(`node`, u)), o.push(this.getDependency(`accessor`, d)), s.push(this.getDependency(`accessor`, f)), c.push(n), l.push(i));
      }
      return Promise.all([Promise.all(a), Promise.all(o), Promise.all(s), Promise.all(c), Promise.all(l)]).then(function (e) {
        let t = e[0],
          a = e[1],
          o = e[2],
          s = e[3],
          c = e[4],
          l = [];
        for (let e = 0, r = t.length; e < r; e++) {
          let r = t[e],
            i = a[e],
            u = o[e],
            d = s[e],
            f = c[e];
          if (r === void 0) continue;
          r.updateMatrix && r.updateMatrix();
          let p = n._createAnimationTracks(r, i, u, d, f);
          if (p) for (let e = 0; e < p.length; e++) l.push(p[e]);
        }
        let u = new Ue(i, void 0, l);
        return I(u, r), u;
      });
    }
    createNodeMesh(e) {
      let t = this.json,
        n = this,
        r = t.nodes[e];
      return r.mesh === void 0 ? null : n.getDependency(`mesh`, r.mesh).then(function (e) {
        let t = n._getNodeRef(n.meshCache, r.mesh, e);
        return r.weights !== void 0 && t.traverse(function (e) {
          if (e.isMesh) for (let t = 0, n = r.weights.length; t < n; t++) e.morphTargetInfluences[t] = r.weights[t];
        }), t;
      });
    }
    loadNode(e) {
      let t = this.json,
        n = this,
        r = t.nodes[e],
        i = n._loadNodeShallow(e),
        a = [],
        o = r.children || [];
      for (let e = 0, t = o.length; e < t; e++) a.push(n.getDependency(`node`, o[e]));
      let s = r.skin === void 0 ? Promise.resolve(null) : n.getDependency(`skin`, r.skin);
      return Promise.all([i, Promise.all(a), s]).then(function (e) {
        let t = e[0],
          n = e[1],
          r = e[2];
        r !== null && t.traverse(function (e) {
          e.isSkinnedMesh && e.bind(r, ln);
        });
        for (let e = 0, r = n.length; e < r; e++) t.add(n[e]);
        if (t.userData.pivot !== void 0 && n.length > 0) {
          let e = t.userData.pivot,
            r = n[0];
          t.pivot = new v().fromArray(e), t.position.x -= e[0], t.position.y -= e[1], t.position.z -= e[2], r.position.set(0, 0, 0), delete t.userData.pivot;
        }
        return t;
      });
    }
    _loadNodeShallow(e) {
      let n = this.json,
        r = this.extensions,
        i = this;
      if (this.nodeCache[e] !== void 0) return this.nodeCache[e];
      let a = n.nodes[e],
        o = a.name ? i.createUniqueName(a.name) : ``,
        s = [],
        c = i._invokeOne(function (t) {
          return t.createNodeMesh && t.createNodeMesh(e);
        });
      return c && s.push(c), a.camera !== void 0 && s.push(i.getDependency(`camera`, a.camera).then(function (e) {
        return i._getNodeRef(i.cameraCache, a.camera, e);
      })), i._invokeAll(function (t) {
        return t.createNodeAttachment && t.createNodeAttachment(e);
      }).forEach(function (e) {
        s.push(e);
      }), this.nodeCache[e] = Promise.all(s).then(function (n) {
        let s;
        if (s = a.isBone === !0 ? new Ce() : n.length > 1 ? new t() : n.length === 1 ? n[0] : new ke(), s !== n[0]) for (let e = 0, t = n.length; e < t; e++) s.add(n[e]);
        if (a.name && (s.userData.name = a.name, s.name = o), I(s, a), a.extensions && F(r, s, a), a.matrix !== void 0) {
          let e = new Ze();
          e.fromArray(a.matrix), s.applyMatrix4(e);
        } else a.translation !== void 0 && s.position.fromArray(a.translation), a.rotation !== void 0 && s.quaternion.fromArray(a.rotation), a.scale !== void 0 && s.scale.fromArray(a.scale);
        if (!i.associations.has(s)) i.associations.set(s, {});else if (a.mesh !== void 0 && i.meshCache.refs[a.mesh] > 1) {
          let e = i.associations.get(s);
          i.associations.set(s, {
            ...e
          });
        }
        return i.associations.get(s).nodes = e, s;
      }), this.nodeCache[e];
    }
    loadScene(n) {
      let r = this.extensions,
        i = this.json.scenes[n],
        a = this,
        o = new t();
      i.name && (o.name = a.createUniqueName(i.name)), I(o, i), i.extensions && F(r, o, i);
      let s = i.nodes || [],
        c = [];
      for (let e = 0, t = s.length; e < t; e++) c.push(a.getDependency(`node`, s[e]));
      return Promise.all(c).then(function (t) {
        for (let e = 0, n = t.length; e < n; e++) {
          let n = t[e];
          n.parent === null ? o.add(n) : o.add(_t(n));
        }
        return a.associations = (t => {
          let n = new Map();
          for (let [t, r] of a.associations) (t instanceof e || t instanceof re) && n.set(t, r);
          return t.traverse(e => {
            let t = a.associations.get(e);
            t != null && n.set(e, t);
          }), n;
        })(o), o;
      });
    }
    _createAnimationTracks(e, t, n, i, a) {
      let o = [],
        s = e.name ? e.name : e.uuid,
        c = [];
      function l(e) {
        e.morphTargetInfluences && c.push(e.name ? e.name : e.uuid);
      }
      P[a.path] === P.weights ? (l(e), e.isGroup && e.children.forEach(l)) : c.push(s);
      let u;
      switch (P[a.path]) {
        case P.weights:
          u = Ee;
          break;
        case P.rotation:
          u = he;
          break;
        case P.translation:
        case P.scale:
          u = m;
          break;
        default:
          u = n.itemSize === 1 ? Ee : m;
      }
      let d = i.interpolation === void 0 ? r : $t[i.interpolation],
        f = this._getArrayFromAccessor(n);
      for (let e = 0, n = c.length; e < n; e++) {
        let n = new u(c[e] + `.` + P[a.path], t.array, f, d);
        i.interpolation === `CUBICSPLINE` && this._createCubicSplineTrackInterpolant(n), o.push(n);
      }
      return o;
    }
    _getArrayFromAccessor(e) {
      let t = e.array;
      if (e.normalized) {
        let e = sn(t.constructor),
          n = new Float32Array(t.length);
        for (let r = 0, i = t.length; r < i; r++) n[r] = t[r] * e;
        t = n;
      }
      return t;
    }
    _createCubicSplineTrackInterpolant(e) {
      e.createInterpolant = function (e) {
        return new (this instanceof he ? Jt : Kt)(this.times, this.values, this.getValueSize() / 3, e);
      }, e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline = !0;
    }
  };
function dn(e, t, n) {
  let r = t.attributes,
    i = new Re();
  if (r.POSITION !== void 0) {
    let e = n.json.accessors[r.POSITION],
      t = e.min,
      a = e.max;
    if (t !== void 0 && a !== void 0) {
      if (i.set(new v(t[0], t[1], t[2]), new v(a[0], a[1], a[2])), e.normalized) {
        let t = sn(N[e.componentType]);
        i.min.multiplyScalar(t), i.max.multiplyScalar(t);
      }
    } else {
      console.warn(`THREE.GLTFLoader: Missing min/max properties for accessor POSITION.`);
      return;
    }
  } else return;
  let a = t.targets;
  if (a !== void 0) {
    let e = new v(),
      t = new v();
    for (let r = 0, i = a.length; r < i; r++) {
      let i = a[r];
      if (i.POSITION !== void 0) {
        let r = n.json.accessors[i.POSITION],
          a = r.min,
          o = r.max;
        if (a !== void 0 && o !== void 0) {
          if (t.setX(Math.max(Math.abs(a[0]), Math.abs(o[0]))), t.setY(Math.max(Math.abs(a[1]), Math.abs(o[1]))), t.setZ(Math.max(Math.abs(a[2]), Math.abs(o[2]))), r.normalized) {
            let e = sn(N[r.componentType]);
            t.multiplyScalar(e);
          }
          e.max(t);
        } else console.warn(`THREE.GLTFLoader: Missing min/max properties for accessor POSITION.`);
      }
    }
    i.expandByVector(e);
  }
  e.boundingBox = i;
  let o = new ae();
  i.getCenter(o.center), o.radius = i.min.distanceTo(i.max) / 2, e.boundingSphere = o;
}
function fn(e, t, n) {
  let r = t.attributes,
    i = [];
  function a(t, r) {
    return n.getDependency(`accessor`, t).then(function (t) {
      e.setAttribute(r, t);
    });
  }
  for (let t in r) {
    let n = Qt[t] || t.toLowerCase();
    n in e.attributes || i.push(a(r[t], n));
  }
  if (t.indices !== void 0 && !e.index) {
    let r = n.getDependency(`accessor`, t.indices).then(function (t) {
      e.setIndex(t);
    });
    i.push(r);
  }
  return ye.workingColorSpace !== `srgb-linear` && `COLOR_0` in r && console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${ye.workingColorSpace}" not supported.`), I(e, t), dn(e, t, n), Promise.all(i).then(function () {
    return t.targets === void 0 ? e : nn(e, t.targets, n);
  });
}
var pn = [`mob_blue_lod`, `mob_red_lod`, `mob_blue`, `mob_red`, `mob_ice`, `cannon_single`, `cannon_triple`, `cannon_nine`, `cannon_pirate`, `hero_gold`, `hero_blue`, `hero_red_titan`, `boss_skeleton`, `dragon_green`, `mage_crimson`, `boss_cleaver_flame`, `enemy_brute`, `road_tile`, `fence_tile`, `gate_frame`, `pickup_panel`, `upgrade_pedestal`, `desert_rock`, `projectile_gold`, `vfx_ring`],
  mn = class {
    files = new Map();
    async load() {
      let e = new yt();
      await Promise.all(pn.map(async t => {
        try {
          this.files.set(t, await e.loadAsync(`./assets/models/` + t + `.glb`));
        } catch (e) {
          throw Error(`モデルを読み込めませんでした (` + t + `)`, {
            cause: e
          });
        }
      }));
    }
    object(e) {
      return this.files.get(e).scene.clone(!0);
    }
    clips(e) {
      return this.files.get(e).animations;
    }
    mesh(e) {
      let t;
      return this.files.get(e).scene.traverse(e => {
        e instanceof C && !t && (t = e);
      }), t;
    }
  },
  hn = {
    shot: [195, 91, .055, `triangle`],
    hit: [116, 47, .07, `triangle`],
    gate: [440, 640, .085, `sine`],
    upgrade: [510, 1150, .22, `sine`],
    impact: [158, 31, .35, `sawtooth`],
    victory: [430, 872, .55, `triangle`]
  },
  gn = class {
    ctx;
    active = new Set();
    last = new Map();
    muted = !1;
    unlock() {
      try {
        this.ctx ??= new AudioContext(), this.ctx.resume().catch(() => {});
      } catch {}
    }
    clear() {
      for (let e of this.active) e.stop();
      this.active.clear(), this.last.clear();
    }
    play(e) {
      let t = this.ctx;
      if (!t || t.state !== `running` || this.muted || this.active.size >= 12) return;
      let n = t.currentTime;
      if (n - (this.last.get(e) ?? -1) < .09) return;
      this.last.set(e, n);
      let [r, i, a, o] = hn[e] ?? hn.hit,
        s = t.createOscillator(),
        c = t.createGain();
      s.type = o, s.frequency.setValueAtTime(r, n), s.frequency.exponentialRampToValueAtTime(i, n + a), c.gain.setValueAtTime(e === `shot` ? .035 : .075, n), c.gain.exponentialRampToValueAtTime(1e-4, n + a), s.connect(c).connect(t.destination), this.active.add(s), s.onended = () => {
        this.active.delete(s), c.disconnect(), s.disconnect();
      }, s.start(), s.stop(n + a);
    }
  };
var   L = e => document.getElementById(e),
  R = L(`field`),
  z = L(`panel`),
  yn = L(`deploy`),
  B = new gn(),
  V = new gt(),
  H,
  U = `menu`,
  W = ``,
  bn = !1,
  G = 0,
  K = 0,
  q = null,
  xn = 0,
  Sn = 0,
  J = 0,
  Y = new Set(),
  Cn = {
    version: 1,
    mute: !1,
    low: !1,
    reduced: matchMedia(`(prefers-reduced-motion: reduce)`).matches,
    best: 0,
    siegeBest: 0
  },
  X = {
    ...Cn
  };
try {
  let e = JSON.parse(localStorage.getItem(`mob-rush.preferences`) ?? `null`);
  e?.version === 1 && (X = {
    version: 1,
    mute: typeof e.mute == `boolean` ? e.mute : Cn.mute,
    low: e.low === !0,
    reduced: typeof e.reduced == `boolean` ? e.reduced : Cn.reduced,
    best: Number.isFinite(e.best) && e.best > 0 ? e.best : 0,
    siegeBest: Number.isFinite(e.siegeBest) && e.siegeBest > 0 ? e.siegeBest : 0
  });
} catch {}
function wn() {
  try {
    localStorage.setItem(`mob-rush.preferences`, JSON.stringify(X));
  } catch {}
}
function Tn() {
  B.muted = X.mute, X.mute && B.clear(), H?.setQuality(!X.low), L(`sound`).value = X.mute ? `off` : `on`, L(`quality`).value = X.low ? `low` : `high`, L(`motion`).value = X.reduced ? `off` : `on`;
}
for (let e of [`sound`, `quality`, `motion`]) L(e).onchange = () => {
  X.mute = L(`sound`).value === `off`, X.low = L(`quality`).value === `low`, X.reduced = L(`motion`).value === `off`, Tn(), wn();
};
function Z() {
  q !== null && R.hasPointerCapture(q) && R.releasePointerCapture(q), q = null, Y.clear(), J = V.x, K = 0, G = performance.now();
}
function En(e) {
  U = e, document.body.dataset.screen = e, L(`home`).hidden = e !== `menu`, L(`hud`).hidden = e === `menu`, L(`pause`).hidden = e !== `play`, L(`settings`).hidden = e === `result`;
}
function Dn() {
  z.open && z.close(), W = ``, Z();
}
function Q(e, t = ``) {
  Z(), B.clear(), W = e;
  let n = {
    pause: `一時停止`,
    settings: `設定`,
    won: `作戦完了`,
    lost: `作戦失敗`,
    error: `起動できませんでした`
  };
  L(`panel-title`).textContent = n[e], L(`panel-label`).textContent = {
    pause: `PAUSED`,
    settings: `OPTIONS`,
    won: `VICTORY`,
    lost: `DEFEAT`,
    error: `LOAD ERROR`
  }[e], L(`message`).textContent = t, L(`message`).hidden = !t, L(`prefs`).hidden = e !== `settings`, L(`resume`).hidden = [`won`, `lost`, `error`].includes(e), L(`resume`).textContent = e === `settings` && U === `menu` ? `閉じる` : `続ける`, L(`retry`).hidden = e === `settings`, L(`retry`).textContent = e === `error` ? `再読み込み` : e === `won` ? `もう一度出撃する` : `もう一度`, L(`back`).hidden = e === `settings` || e === `error`, z.open || z.showModal();
}
function On(e = !1) {
  bn && (Dn(), e ? V.retry() : V = new gt(), Z(), H.clearEffects(), B.clear(), B.unlock(), En(`play`), Pn());
}
yn.onclick = () => On(), L(`settings`).onclick = () => Q(`settings`), L(`pause`).onclick = () => Q(`pause`), L(`resume`).onclick = Dn, L(`retry`).onclick = () => {
  W === `error` ? location.reload() : On(W !== `won`);
}, L(`back`).onclick = () => {
  window.location.assign(`./`);
}, z.addEventListener(`cancel`, e => {
  e.preventDefault(), (W === `pause` || W === `settings`) && Dn();
});
var kn = () => U === `play` && !z.open && (V.controllable ?? V.combat);
R.onpointerdown = e => {
  kn() && q === null && e.isPrimary && e.button === 0 && (B.unlock(), q = e.pointerId, R.setPointerCapture(q), Sn = e.clientX, xn = V.x);
};
function An(e) {
  e.pointerId === q && kn() && (J = Math.max(-4.9, Math.min(4.9, xn + (e.clientX - Sn) * 12 / R.clientWidth)));
}
R.onpointermove = An, R.onpointerup = e => {
  e.pointerId === q && (An(e), q = null);
}, R.onpointercancel = R.onlostpointercapture = e => {
  e.pointerId === q && (q = null);
}, window.addEventListener(`keydown`, e => {
  e.code === `Escape` && !e.repeat && U === `play` && !z.open ? (e.preventDefault(), Q(`pause`)) : kn() && [`KeyA`, `KeyD`, `ArrowLeft`, `ArrowRight`].includes(e.code) && (e.preventDefault(), B.unlock(), Y.add(e.code));
}), window.addEventListener(`keyup`, e => Y.delete(e.code));
function jn() {
  U === `play` && !z.open ? Q(`pause`) : Z();
}
window.addEventListener(`blur`, jn), document.addEventListener(`visibilitychange`, () => {
  document.hidden ? jn() : Z();
});
var Mn = {
    intro: `巨骸骨との遭遇`,
    flight: `吹き飛ばし`,
    landing: `強化地点に着地`,
    desert: `強化地点を防衛`,
    march: `進軍`,
    battle: ``,
    death: `撃破`,
    won: `作戦完了`,
    lost: `作戦失敗`
  },
  Nn = Object.fromEntries([`chapter`, `objective`, `health`, `value`, `hint`, `shots`, `power`, `weapon`, `lives`].map(e => [e, L(e)]));
function $(e, t) {
  Nn[e].textContent !== t && (Nn[e].textContent = t);
}
// HUD values come from the same live targets/attack geometry used by combat.
function Pn() {
  const definition = E[V.index];
  const phase = V.phase;
  const boss = V.boss;
  const enemies = V.targets.filter(target => ["crowd", "brute"].includes(target.kind) && target.hp > 0);
  const leader = enemies.reduce((first, enemy) => !first || enemy.z > first.z ? enemy : first, null);
  const nearest = leader ? RULES.breachZ - leader.z : Infinity;
  const flank = leader?.x < -1 ? "左" : leader?.x > 1 ? "右" : "中央";
  const attack = V.attack;
  document.body.dataset.phase = phase;
  document.body.dataset.danger = U === "play" && ((phase === "desert" && nearest < 9) || (phase === "battle" && V.lives === 1)) ? "high" : "normal";
  document.body.dataset.reducedMotion = String(X.reduced);
  R.setAttribute("aria-valuenow", V.x.toFixed(2));
  $("chapter", phase === "desert" ? "DESERT SIEGE" : phase === "march" ? "RETURN ROUTE" : ["battle", "death"].includes(phase) ? `BOSS ${V.index + 1} / 4` : "MOB RUSH");
  $("objective", phase === "battle" ? (V.index === 3 ? "巨骸骨との再戦" : definition.name) : phase === "march" ? `${definition.name}へ進軍` : Mn[phase]);
  Nn.health.hidden = !boss;
  if (boss) Nn.health.firstElementChild.style.width = `${100 * boss.hp / boss.max}%`;
  const remainingHp = enemies.reduce((sum, target) => sum + target.hp, 0);
  $("value", boss ? `HP ${boss.hp.toLocaleString()} / ${boss.max.toLocaleString()}` : phase === "desert" ? `残敵HP ${remainingHp.toLocaleString()} ・ 防衛線まで ${Math.max(0, nearest).toFixed(1)}m` : phase === "march" ? `${Math.min(100, Math.round(100 * V.time / V.marchSec))}%` : "");
  let hint = "";
  let tone = "normal";
  if (phase === "intro") hint = V.time > 8.8 ? "全幅攻撃！ 衝撃に備えよう" : V.time < 6 ? "右の ×3 に狙いを合わせよう" : "";
  if (phase === "flight") hint = V.time < .7 ? "砲台が吹き飛ばされた！" : V.time < 1.7 ? "赤巨人" : V.time < 2.55 ? "緑のドラゴン" : V.time < 3.7 ? "紅の術者" : "強化地点へ";
  if (phase === "landing") hint = "着地！ 敵が迫っている";
  if (phase === "desert") {
    const vanguard = enemies.some(target => target.id === "front");
    if (nearest < 8) {
      hint = flank + "の敵が防衛線目前！";
      tone = "danger";
    } else if (V.party.shots < 10) hint = "左の台と +1 で増員";
    else if (vanguard) hint = "中央の先鋒を迎撃！";
    else if (!V.party.gold) hint = "右の銀台で黄色弾へ";
    else if (leader?.kind === "brute") hint = flank + "の大型兵を迎撃！";
    else hint = "前線を迎撃。余裕があれば右の金台へ";
  }
  if (phase === "march") hint = "次の敵へ進軍中 ・ 左右に移動できます";
  if (phase === "death") hint = "撃破！ 次の戦場へ";
  if (phase === "battle") {
    if (attack && attack.age <= (attack.warn ?? definition.warn) + (attack.hold ?? definition.hold)) {
      tone = attack.kind === "split" ? "safe" : "danger";
      const lane = attack.safeX < -1 ? "左" : attack.safeX > 1 ? "右" : "中央";
      const action = attack.kind === "split" ? lane + "の緑の安全帯へ！" : "予告帯の外へ回避！";
      hint = `${attack.attackName ?? definition.attackName} ・ ${action}`;
    } else {
      hint = "装甲が開いた！　正面に戻って反撃 ×2";
      tone = "counter";
    }
  }
  Nn.hint.dataset.tone = tone;
  $("hint", hint);
  $("shots", String(V.party.shots));
  $("power", String(V.party.power));
  $("weapon", V.party.gold ? "黄色弾" : "青小人");
  $("lives", ["battle", "death", "march"].includes(phase) ? "♥".repeat(Math.max(0, V.lives)) : "—");
}

function Fn(now) {
  // Up to 150ms of real time can be caught up without changing combat speed.
  // Pausing clears the accumulator, so a hidden tab never fires queued attacks.
  const delta = Math.max(0, Math.min(.15, (now - G) / 1000));
  G = now;
  let advanced = 0;
  if (U === "play" && !z.open && !document.hidden) {
    K += delta;
    for (let count = 0; count < 10 && K + 1e-10 >= O; count++) {
      if (V.controllable ?? V.combat) {
        const axis = Number(Y.has("KeyD") || Y.has("ArrowRight")) - Number(Y.has("KeyA") || Y.has("ArrowLeft"));
        if (axis) J = Math.max(-4.9, Math.min(4.9, V.x + axis * 8 * O));
      }
      const previous = V.phase;
      V.step(J);
      K = Math.max(0, K - O);
      advanced += O;
      if (previous !== V.phase) {
        // Normal clears preserve held input and drag capture. Cinematic entry is
        // the only phase change that intentionally releases player control.
        if (["flight", "landing"].includes(V.phase)) {
          if (q !== null && R.hasPointerCapture(q)) R.releasePointerCapture(q);
          q = null;
          Y.clear();
          J = V.x;
        } else if (previous === "landing") {
          J = V.x;
        }
      }
      for (const event of V.feedback) { H.effect(event, V); B.play(event.cue); }
      V.feedback.length = 0;
      if (V.phase === "won" || V.phase === "lost") {
        Pn();
        En("result");
        const won = V.phase === "won";
        if (won) { X.siegeBest = X.siegeBest ? Math.min(X.siegeBest, V.elapsed) : V.elapsed; wn(); }
        Q(won ? "won" : "lost", won ? `巨骸骨を撃破しました。\n作戦時間 ${Math.round(V.elapsed)} 秒 最速 ${Math.round(X.siegeBest)} 秒` : V.reason);
        if (won) B.play("victory");
        break;
      }
    }
    Pn();
  }
  // The won screen may finish its death animation; combat time stays frozen.
  const visualDelta = U === "result" && V.phase === "won" ? delta : advanced;
  if (U !== "menu") H.draw(V, false, X.reduced, visualDelta);
  requestAnimationFrame(Fn);
}
async function In() {
  try {
    let e = new mn();
    await e.load(), H = new vn(R, e), Tn(), yn.textContent = `出撃する`, yn.disabled = !1, bn = !0, G = performance.now(), requestAnimationFrame(Fn);
    if (new URLSearchParams(location.search).get("continue") === "1") On();
  } catch (e) {
    console.error(e), Q(`error`, e instanceof Error && e.message.includes(`モデル`) ? e.message : `WebGL 2 を利用できるブラウザで開いてください。`);
  }
}
R.addEventListener("webglcontextlost", event => {
  event.preventDefault();
  Q("error", "描画接続が切れました。再読み込みして再開してください。");
});
In();
