# 建筑细节清单（九宫格法）与 spec 草案

> 方法来源：img2threejs 的 `detailInventory`——把参考图切成 3×3 逐区扫描，
> 强制每个"决定建筑身份的细节"落到一个具体部件上，不接受空泛描述。
> 切片工具输出在 `C:/Users/Administrator/WorkBuddy/2026-11-18-19-02-21/img2-test/detail-inventory/`。
> 用途：给 Codex 一个"逐部件可勾选"的建模清单，避免只做大轮廓。

---

## A. 图书馆（来源：建设-095.jpg 航拍，中心格 zone-r1c1 最清晰）

参考图九宫格位置说明：
- r0 = 上排（背景城区/天空），r1 = 中排（图书馆主体），r2 = 下排（台阶/广场/前景）
- c0/c1/c2 = 左/中/右列

### 细节清单（每项 → 建议部件名）

| 分区 | 视觉细节 | 落到部件 / 材质 |
|---|---|---|
| r1c1 | **中央圆形玻璃穹顶**，带放射状格栅（约 16～24 条径向肋），直径约为圆形体量的 40% | `roof.oculus` — 半球/扁球玻璃 + 径向肋条 |
| r1c1 | **一条矩形玻璃采光带**，从穹顶边缘斜向延伸至另一侧 | `roof.skylight` — 长条玻璃 + 边框 |
| r1c1 | **深色平屋面**（沥青/深灰），环形分布 | `roof.deck` — 深灰材质 roughness 高 |
| r1c1 | **屋面外缘一圈蓝→绿渐变 LED 灯带**，沿弧形边连续 | `eave.ledRing` — 发光环，夜景开启 |
| r1c1 | 顶层**弧形玻璃幕墙**，被竖向窗框等分（每格窄而密） | `upper.glazing` — 半透明蓝玻璃，标记夜景发光 |
| r1c2/r2c2 | **3 层水平窗带**，每层由密集小方窗组成，层间有浅色横带分隔 | `facade.windowBand[0..2]` + `facade.spandrel` |
| r2c1 | 环形**出挑檐口**（白色/浅色），厚度可见，环绕整栋 | `eave.cornice` |
| r2c1 | 单侧**宽大台阶**（目测 5～8 级）+ 入口平台，正对弧面 | `entry.stairs` + `entry.platform` |
| r2c0/r2c2 | 底层**架空柱廊**（细立柱支撑上部体量），夜间灯带下方可见阴影 | `base.pilotis` |
| 全图 | 整体为**微椭圆**，长轴方向不确定；scene 中按 campus-data 的 w/d 适配 | 由 `spec.w/d` 决定，勿写死圆 |

### spec 草案（可直接对照 `createPhotoBuildingKit` 的 library 分支）

```js
library: {
  tiers: 3,                       // 3 层窗带
  shape: 'ellipse',               // 微椭圆，非正圆
  roof: { type:'flat', deck:'#2a2f38',
          oculus:{r:0.4, glass:true, radialRibs:20},
          skylight:'diagonal-strip' },
  eave: { cornice:'#e6ddc8', ledRing:['#2f6fff','#23d18b'] },
  glazing:{ top:'#28576c', night:true, mullions:'dense' },
  facade:{ windowBands:3, bandRatio:[1,1,1], spandrel:'#d8d2c4' },
  entry:{ stairs:6, platform:true, side:'+x' },
  base:{ pilotis:true }
}
```

---

## B. 主楼 H 楼（来源：建设-090.jpg 正面 + 官网-009 雪中航拍）

- r1c1（塔身上部）：**灰绿色四坡顶**、塔顶**小尖塔 + 旗杆**、四角**小装饰尖塔**、方形塔身密排方窗、多层水平檐线。
- r1c0/r1c2（两翼）：**连续半圆拱窗**（二层）、白色窗框、水平线脚分层。
- r2c1（入口）：**多柱柱廊**（约 6～8 根高柱）、柱头装饰、山花、上部 ornament。
- 全图：**严格左右对称**；塔楼高 ≈ 两翼 1.4～1.5 倍；外墙白/浅灰。

### spec 草案

```js
hBuilding: {
  symmetry:'mirror-x',
  tower:{ floors:5, roof:'hip', roofColor:'#5a6b62',
          finial:true, flagpole:true, cornerPinnacles:4 },
  wings:{ floors:4, archedWindows:'continuous', windowFrame:'#f0efe8' },
  portico:{ columns:7, order:'doric', pediment:true },
  wall:'#eceae2', corniceBands:3
}
```

---

## C. 逐区扫描法对 Codex 其余建筑的提示

对 `photo-buildings.js` 里每栋楼，建议都用同样的九宫格法过一遍照片，
把"细节落到部件"这条规则贯彻下去。当前照片可支撑的还有：

- **功学楼 gong**（建设-093.jpg，正面清晰）：红色洋葱穹顶→`roof.onion`；小红塔→`roof.turret`；
  4 柱山花门廊→`portico`；宝瓶栏杆阳台→`balcony.balusters`；绿玻璃→`window.glass='#5a8f7a'`。
- **研学楼 research1**（建设-094.jpg）：白穹顶→`dome.white`；鼓座环窗→`drum.windows`；
  两翼连续拱窗→`wing.arches`。
- **学生公寓 d8/d10/d12**（建设-092.jpg）：橙色端墙→`gable='#d98b4a'`；灰白横带→`belt`；
  中央蓝玻璃凸体→`core.glazing`；屋顶白框架→`roof.frame`；深竖条窗→`window.strip`。

---

## D. 三点纪律（来自 img2threejs，值得保留）

1. **先观察再推断**：先列肉眼可见的，再解释它是什么结构，不要反过来。
2. **细节必须落地**：每个特征都要对应一个真实部件或材质字段，不能只写在注释里。
3. **单图不可证背面**：照片看不到的立面按对称/同构推断，并在 spec 里标注"推断"，别假装见过。

---

*生成：2026-11-19 ｜ 切片工具：img2threejs `build_detail_inventory.py` ｜ 逐区描述：WorkBuddy 读图*
