// The arc wraps the lower plaza. Distances use the main-building axis.
export const forecourt = {
  halfWidth:20.1, north:19.8, landing:27.4,
  arcCenter:72.8, radius:40, tread:.55, riser:.10, count:10,
  lower:.24, pavingStart:.31,
};
forecourt.upper=forecourt.lower+forecourt.count*forecourt.riser;

export const sunPlaza = {z:47.40, tiers:[[11.65,8.35],[11.15,7.92],[10.72,7.57]]};
export const podiumRiser=.115;
export const colonnadeSteps=[1.98,1.78,1.58];
export const podiumTop=forecourt.lower+podiumRiser*colonnadeSteps.length;

export function stairEdge(x,index) {
  const radius=forecourt.radius-index*forecourt.tread;
  return forecourt.arcCenter-Math.sqrt(radius**2-x*x);
}

export function landingHeight(z) {
  const t=Math.max(0,Math.min(1,(z-forecourt.north)/(forecourt.landing-forecourt.north)));
  return forecourt.pavingStart+t*(forecourt.upper-forecourt.pavingStart);
}

export function forecourtSideSegments() {
  const x=forecourt.halfWidth;
  const segments=[
    [forecourt.north,forecourt.landing,forecourt.pavingStart,forecourt.upper],
    [forecourt.landing,stairEdge(x,0),forecourt.upper,forecourt.upper],
  ];
  for(let i=0;i<forecourt.count;i++){
    const level=forecourt.upper-(i+1)*forecourt.riser;
    segments.push([stairEdge(x,i),stairEdge(x,i+1),level,level]);
  }
  return segments;
}

function smooth(t){
  const s=Math.max(0,Math.min(1,t));
  return s*s*(3-2*s);
}

// The surrounding grounds rise slightly toward the higher frontage, over a
// broad area. The main change in elevation is carried by the stone steps.
export function forecourtGround(x,z) {
  if(z<=20.6||z>=45.6||Math.abs(x)>=39)return 0;
  const across=Math.abs(x);
  const rise=smooth((z-20.6)/8.2)*(1-smooth((z-33.4)/12.2));
  const grounds=smooth((across-7.5)/10)*(1-smooth((across-22)/17));
  return .34*rise*grounds;
}

// The border follows the visible apron, between the two lake banks.
export const plazaBorder=[
  [20.1,stairEdge(20.1,forecourt.count)],[19.2,46.7],[15.95,50.2],[12.2,53.1],
  [8.25,55.1],[3.4,56.2],[0,56.35],
];

function insideApron(x,z) {
  if(z<plazaBorder[0][1])return true;
  for(let i=1;i<plazaBorder.length;i++){
    const [right,far]=plazaBorder[i];
    if(z>far)continue;
    const [left,near]=plazaBorder[i-1];
    return x<=left+(right-left)*(z-near)/(far-near);
  }
  return false;
}

export function forecourtSurface(x,z) {
  const X=Math.abs(x),{halfWidth,north,count,riser,upper,lower}=forecourt;
  if(z<north||X>halfWidth)return 0;
  if(z<=stairEdge(X,0))return landingHeight(z);
  for(let i=1;i<=count;i++)if(z<stairEdge(X,i))return upper-i*riser;
  return insideApron(X,z)?lower:0;
}

export function podiumSurface(x,z,columnZ,layout) {
  let y=0;
  for(const [i,[rx,rz]] of sunPlaza.tiers.entries()){
    if((x/rx)**2+((z-sunPlaza.z)/rz)**2<=1)y=forecourt.lower+(i+1)*podiumRiser;
  }
  const dz=z-(columnZ-layout.radius),angle=Math.abs(Math.atan2(x,dz));
  if(angle<=layout.halfAngle){
    const delta=Math.abs(Math.hypot(x,dz)-layout.radius);
    for(const [i,offset] of colonnadeSteps.entries()){
      if(delta<=offset)y=Math.max(y,forecourt.lower+(i+1)*podiumRiser);
    }
  }
  return y;
}
