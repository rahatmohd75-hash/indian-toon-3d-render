
  if (facing === 'left' && (view === 'side' || view === 'three_quarter' || view === 'three_quarter_back')) {
    ctx.translate(283, 0);
    ctx.scale(-1, 1);
    ctx.translate(-283, 0);
  }
  // Seated pose: draw real bent legs grounded at y=700 (never shift feet off canvas!)
  const isSitting = pose === 'sitting';

  const isWave = gesture === 'wave';
  const isWalkingAny = !isSitting && (walkSpeed > 0 || walkPhase !== null);

  if ((view === 'three_quarter' || view === 'three_quarter_back') && isWalkingAny) {
    const u3Q = walkPhase !== null ? walkPhase : (t * walkSpeed * 0.5);
    draw3QWalk(ctx, spec, pal, bm, u3Q, view === 'three_quarter_back', {
      emotion, gesture, handPose, handProp, blink, lookX, lookY,
      viseme, mouthOpen, headTurn, headNod, closeUp, fx, t, animated, in3D, dsSway,
    });
    ctx.restore();
    return;
  }

  if (view === 'side') {
    const isWalking = !isSitting && (walkSpeed > 0 || walkPhase !== null);
    // 1 full cycle (u: 0..1) = 2 steps (L+R), so walkSpeed is in steps/sec (2.0 = standard 2 steps/sec)
    const u = walkPhase !== null ? walkPhase : (t * walkSpeed * 0.5);
    const walkBob = isWalking ? evalWalkBob(u) : 0;
    const contraArm = Math.cos((u - 0.03) * Math.PI * 2);

    if (!in3D) drawEllipse(ctx, 285, 704, (bm.legWide ? 42 : 38) + (isWalking ? 8 : 0), 7, '#dedde0', 0);

    if (isWalking) {
      const legFront = evalWalkLeg(u);
      const legBack = evalWalkLeg(u + 0.5);

      ctx.save();
      const bSwing = contraArm * 28;
      const bElbX = 282 + bSwing * 0.45 - 4;
      const bHandX = 284 + bSwing;
      const bHandY = 505 - Math.abs(bSwing) * 0.15;
      drawArmStroke(ctx, `M282,${396 + walkBob} Q${bElbX},${452 + walkBob} ${bHandX},${bHandY + walkBob}`, sleeveShade, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, bHandX, bHandY + 7 + walkBob, pal.shade, 1, 'relaxed', null, bm.handScale);
      ctx.restore();

      drawSideLegWalk(ctx, legBack, true, walkBob, pal, spec.shorts, bm.legWide);
      drawSideLegWalk(ctx, legFront, false, walkBob, pal, spec.shorts, bm.legWide);
      if (spec.outfit === 'saree') {
        // Compute exact hip->knee->ankle world coords of BOTH legs so the saree fabric
        // dynamically flares/stretches across the full stride with ZERO leg clipping!
        const evalPts = (pose) => {
          const hR = (pose.hip * Math.PI) / 180;
          const kR = ((pose.hip + pose.knee) * Math.PI) / 180;
          const hipY = 534 + walkBob;
          const kneeX = 282 - 75 * Math.sin(hR);
          const kneeY = hipY + 75 * Math.cos(hR);
          const ankleX = kneeX - 76 * Math.sin(kR);
          const ankleY = kneeY + 76 * Math.cos(kR);
          return { kneeX, kneeY, ankleX, ankleY };
        };
        const pF = evalPts(legFront);
        const pB = evalPts(legBack);
        const kneeMinX = Math.min(252, Math.min(pF.kneeX, pB.kneeX) - 18);
        const kneeMaxX = Math.max(310, Math.max(pF.kneeX, pB.kneeX) + 18);
        const hemMinX = Math.min(246, Math.min(pF.ankleX, pB.ankleX) - 20);
        const hemMaxX = Math.max(316, Math.max(pF.ankleX, pB.ankleX) + 20);
        const waistY = 528 + walkBob;
        const hemY = 682 + walkBob * 0.35;
        const midHemX = (hemMinX + hemMaxX) * 0.5;
        const strideSpread = hemMaxX - hemMinX;
        const leadX = Math.max(pF.ankleX, pB.ankleX);

        // Full dynamically flared saree skirt enveloping both knees & shins (only shoes peek below!)
        const skirtD = `M256,${waistY} H308 C${kneeMaxX},${waistY + 76} ${hemMaxX + 3},${hemY - 36} ${hemMaxX},${hemY} Q${midHemX},${hemY + 10} ${hemMinX},${hemY} C${hemMinX - 3},${hemY - 36} ${kneeMinX},${waistY + 76} 256,${waistY} Z`;
        drawPath(ctx, skirtD, pal.top, 4.2, pal.ink);
        // Subtle shaded back-half cloth fold showing depth between striding legs
        const shadeD = `M256,${waistY} H280 L${midHemX - 4},${hemY + 4} Q${(hemMinX + midHemX) * 0.5},${hemY + 4} ${hemMinX},${hemY} C${hemMinX - 3},${hemY - 36} ${kneeMinX},${waistY + 76} 256,${waistY} Z`;
        drawPath(ctx, shadeD, pal.pant, 0);
        // Re-stroke crisp outer ink contour over shade
        drawPath(ctx, skirtD, null, 4.2, pal.ink);
        // Gold saree border following the flared hem curve seamlessly
        drawPath(ctx, `M${hemMinX + 2},${hemY - 11} Q${midHemX},${hemY - 1} ${hemMaxX - 2},${hemY - 11}`, null, 4.8, pal.gold);
        // Flowing center & forward saree pleats stretching naturally with the stride
        drawPath(ctx, `M280,${waistY + 6} Q${midHemX},${waistY + 84} ${midHemX + 2},${hemY + 2}`, null, 2.2, pal.ink);
        if (strideSpread > 86) {
          drawPath(ctx, `M294,${waistY + 8} Q${(294 + leadX) * 0.5},${waistY + 82} ${leadX + 2},${hemY - 2}`, null, 2.0, pal.pantStripe);
        }
      }
    } else if (isSitting) {
      drawSideSeatedLegs(ctx, pal, { shorts: spec.shorts, outfit: spec.outfit, legWide: bm.legWide, in3D });
    } else {
      if (spec.outfit === 'saree') {
        drawPath(ctx, 'M258,686H280L284,702H257Q254,696 258,686Z', pal.shoeDark, 3.5, pal.ink);
        drawPath(ctx, 'M282,686H304Q326,694 322,702H281Q278,695 282,686Z', pal.shoe, 3.5, pal.ink);
        drawPath(ctx, 'M256,528 H308 L314,688 Q282,696 248,688 Z', pal.top, 4.2, pal.ink);
        drawPath(ctx, 'M250,676 Q282,684 313,676', null, 5.0, pal.gold);
        drawPath(ctx, 'M284,534 L288,690', null, 2.4, pal.ink);
      } else {
        if (spec.shorts) {
          drawPath(ctx, 'M266,530H290L276,688H260Z', pal.shade, 4, pal.ink);
          drawPath(ctx, 'M278,530H301V688H284Z', pal.skin, 4, pal.ink);
          drawPath(ctx, 'M265,530H291L285,604H262Z', pal.pant, 4, pal.ink);
          drawPath(ctx, 'M277,530H302V604H282Z', pal.pantLit, 4, pal.ink);
        } else if (bm.legWide) {
          drawPath(ctx, 'M264,536 H292 L277,688 H258 Z', pal.pant, 4, pal.ink);
          drawPath(ctx, 'M278,536 H305 V688 H284 Z', pal.pantLit, 4, pal.ink);
        } else {
          drawPath(ctx, 'M266,530H290L276,688H260Z', pal.pant, 4, pal.ink);
          drawPath(ctx, 'M278,530H301V688H284Z', pal.pantLit, 4, pal.ink);
        }
        drawPath(ctx, 'M258,686H280L284,702H257Q254,696 258,686Z', pal.shoeDark, 3.5, pal.ink);
        drawPath(ctx, 'M282,686H304Q328,694 324,702H281Q278,695 282,686Z', pal.shoe, 3.5, pal.ink);
        drawEllipse(ctx, 302, 692, 8, 2.5, pal.shoeHi, 0);
        drawPath(ctx, 'M258,698H322', null, 2, pal.soleLine);
      }
    }

    ctx.save();
    if (isSitting) ctx.translate(0, 54);
    else if (isWalking) ctx.translate(0, walkBob);

    // Side Torso (authentic round protruding belly for 'heavy'!)
    const baseFill = spec.outfit === 'nehru_vest' ? pal.vest : (spec.outfit === 'saree' ? (pal.blouse || pal.top) : pal.top);
    const shadeFill = spec.outfit === 'nehru_vest' ? pal.vestShade : (spec.outfit === 'saree' ? (pal.blouseShade || pal.topShade) : pal.topShade);
    if (spec.bodyType === 'heavy') {
      if (spec.outfit === 'nehru_vest') {
        drawPath(ctx, 'M250,528 H324 C324,544 316,554 304,556 Q282,560 258,554 C250,548 248,538 250,528 Z', pal.top, 4, pal.ink);
      }
      const sideHeavyD = 'M252,376 Q282,364 308,376 C322,404 346,456 334,504 C326,528 312,538 286,542 Q256,542 246,526 C236,488 238,408 252,376 Z';
      drawPath(ctx, sideHeavyD, baseFill, 0);
      drawPath(ctx, 'M252,376 L268,374 V538 L248,528 C236,488 238,408 252,376 Z', shadeFill, 0);
      drawPath(ctx, sideHeavyD, null, 4.5, pal.ink);
      if (spec.outfit === 'nehru_vest') {
        for (const [bx, by] of [[322, 422], [332, 456], [330, 490]]) {
          drawEllipse(ctx, bx, by, 3.5, 3.5, pal.gold, 1.5, pal.ink);
        }
      }
    } else {
      const sideD = spec.bodyType === 'slim' || spec.bodyType === 'petite'
        ? 'M262,374 Q283,364 304,374 C314,405 313,500 304,536 Q283,547 262,536 C253,505 253,405 262,374 Z'
        : 'M258,374Q283,362 308,374C321,405 320,500 310,536Q283,549 256,536C245,505 246,405 258,374Z';
      drawPath(ctx, sideD, baseFill, 0);
      drawPath(ctx, 'M258,376L270,374V542L256,536C245,505 246,405 258,376Z', shadeFill, 0);
      if (spec.outfit === 'striped_tee') drawPath(ctx, 'M252,432 H313 V460 H252 Z', pal.stripe || '#f7ca4d', 2, pal.ink);
      if (spec.outfit === 'blazer_suit') { drawPath(ctx, 'M294,376 L312,384 L306,426 L292,404 Z', '#ffffff', 2.2, pal.ink); drawPath(ctx, 'M302,392 L313,402 L310,444 L300,432 Z', pal.accent || '#a82636', 2.2, pal.ink); }
      if (spec.outfit === 'chaiwala_kurta') {
        drawPath(ctx, 'M253,478 H312 L305,536 Q283,548 260,536 Z', pal.apron, 2.5, pal.ink);
        drawPath(ctx, 'M264,374 H284 L288,486 H262 Z', pal.gamcha, 2.5, pal.ink);
      }
      if (spec.outfit === 'kurti_dupatta' || spec.outfit === 'saree') {
        drawPath(ctx, 'M262,374 L288,378 L312,504 L298,518 L260,402 Z', spec.outfit === 'saree' ? pal.top : pal.dupatta, 2.5, pal.ink);
      }
      drawPath(ctx, sideD, null, 4.5, pal.ink);
      if (spec.outfit === 'hoodie') drawPath(ctx, 'M253,526H312M253,392Q252,410 268,410', null, 2.5, pal.ink);
    }

    // Side Head
    ctx.save();
    const walkHeadLag = isWalking ? Math.sin((u - 0.08) * Math.PI * 4) * 1.4 : 0;
    ctx.translate(283, 374);
    if (headNod || walkHeadLag) ctx.rotate(((headNod + walkHeadLag) * Math.PI) / 180);
    if (spec.headScale !== 1.0) ctx.scale(spec.headScale, spec.headScale);
    ctx.translate(-283, -374);

    const sideHeadD = spec.faceShape === 'broad_jaw'
      ? 'M208,304 C210,252 246,230 284,230 C328,230 352,262 348,308 Q360,318 346,326 C348,358 320,382 280,382 C242,382 208,354 208,304 Z'
      : 'M213,305C215,255 250,235 283,235C325,235 348,265 344,308Q356,318 343,325C345,355 318,378 280,378C245,378 215,350 213,305Z';
    drawPath(ctx, sideHeadD, pal.skin, 4.5, pal.ink);
    drawPath(ctx, 'M255,300H281C283,335 276,365 266,376Q235,368 222,340Z', pal.shade, 0);
    drawSideHair(ctx, spec.hairStyle, pal);
    drawEllipse(ctx, 271, 318, 10, 14, pal.skin, 4, pal.ink);
    drawPath(ctx, 'M273,314Q278,320 271,325', null, 2.5, pal.ink);
    const sEyeY = spec.faceShape === 'broad_jaw' ? 308 : 310;
    if (blink > 0.78) {
      drawPath(ctx, `M309,${sEyeY + 1} Q317,${sEyeY + 4} 324,${sEyeY + 1}`, null, 3.2, pal.ink);
    } else {
      drawEllipse(ctx, 317, sEyeY, 8, Math.max(2, 10.5 * (1 - blink * 0.82)), '#ffffff', 3, pal.ink);
      drawEllipse(ctx, 319 + lookX * 0.5, sEyeY + 1 + lookY * 0.5, 4.4, 5.8, pal.ink, 0);
      drawEllipse(ctx, 321 + lookX * 0.5, sEyeY - 2 + lookY * 0.5, 1.8, 1.8, '#ffffff', 0);
    }
    const sBrowW = spec.faceShape === 'broad_jaw' ? 5.2 : (spec.eyelashes ? 3.4 : 4.5);
    const sBrowCol = spec.faceShape === 'broad_jaw' ? pal.hair : pal.ink;
    if (emotion === 'angry') {
      drawPath(ctx, `M306,${sEyeY - 22} L328,${sEyeY - 14}`, null, sBrowW + 0.5, sBrowCol);
    } else if (emotion === 'sad') {
      drawPath(ctx, `M306,${sEyeY - 15} Q317,${sEyeY - 22} 327,${sEyeY - 21}`, null, sBrowW, sBrowCol);
    } else if (emotion === 'shocked') {
      drawPath(ctx, `M306,${sEyeY - 24} Q317,${sEyeY - 30} 328,${sEyeY - 24}`, null, sBrowW, sBrowCol);
    } else {
      drawPath(ctx, `M307,${sEyeY - 19} Q317,${sEyeY - 23} 327,${sEyeY - 19}`, null, sBrowW, sBrowCol);
    }
    if (spec.glasses) drawGlasses(ctx, false, pal, true, [260, 303], sEyeY);
    drawEllipse(ctx, 314, 329, 11, 5.8, pal.cheek, 0, null, 0, 0.55);
    const sideSpeaking = (viseme && viseme !== 'closed') || mouthOpen > 0.20;
    if (sideSpeaking) {
      drawEllipse(ctx, 326, 344, 7.2, 6.2, pal.mouthDark, 3, pal.ink);
    } else if (emotion === 'shocked') {
      drawEllipse(ctx, 326, 345, 7.5, 9.5, pal.mouthDark, 3.2, pal.ink);
    } else if (emotion === 'sad') {
      drawPath(ctx, 'M318,348 Q327,341 335,348', null, 3.2, pal.ink);
    } else if (emotion === 'angry') {
      drawPath(ctx, 'M317,347 L335,344', null, 3.5, pal.ink);
    } else if (emotion === 'neutral' || emotion === 'thinking') {
      drawPath(ctx, 'M319,345 Q327,346 335,345', null, 3.2, pal.ink);
    } else {
      drawPath(ctx, 'M318,343 Q327,349 336,343', null, 3.2, pal.ink);
    }
    if (spec.mustache) drawMustache(ctx, spec.mustache, pal, true);
    drawComicFX(ctx, fx, t);
    ctx.restore();

    // Front Side Arm (supports wave, explain, point, hold + natural walk swing!)
    if (gesture === 'point') {
      drawArmStroke(ctx, 'M280,396 Q314,398 354,396', sleeveCol, pal.ink, bm.armOuter - 1, bm.armInner - 1);
      drawHandPose(ctx, 360, 396, pal.skin, 1, 'relaxed', handProp, bm.handScale);
    } else if (gesture === 'wave' || gesture === 'explain') {
      const gx = 326 + (gesture === 'wave' ? waveOsc * 0.45 : 0);
      const gy = gesture === 'wave' ? 404 - Math.abs(waveOsc) * 0.4 : 430 + Math.sin(t * 4) * 3;
      drawArmStroke(ctx, `M280,396 Q296,446 ${gx},${gy}`, sleeveCol, pal.ink, bm.armOuter - 1, bm.armInner - 1);
      drawHandPose(ctx, gx + 4, gy - 4, pal.skin, 1, handPose, handProp, bm.handScale);
    } else if (gesture === 'celebrate') {
      const cy = 328 - Math.abs(Math.sin(t * 7)) * 12;
      drawArmStroke(ctx, `M280,396 Q304,362 326,${cy}`, sleeveCol, pal.ink, bm.armOuter - 1, bm.armInner - 1);
      drawHandPose(ctx, 329, cy - 6, pal.skin, 1, 'relaxed', null, bm.handScale);
    } else if (gesture === 'thinking') {
      const ty = 368 + Math.sin(t * 2.5) * 2;
      drawArmStroke(ctx, `M280,396 Q312,414 316,${ty}`, sleeveCol, pal.ink, bm.armOuter - 1, bm.armInner - 1);
      drawHandPose(ctx, 314, ty - 4, pal.skin, 1, 'relaxed', null, bm.handScale);
    } else if (gesture === 'hold' || handProp) {
      drawArmStroke(ctx, 'M280,396 Q292,448 326,442', sleeveCol, pal.ink, bm.armOuter - 1, bm.armInner - 1);
      drawHandPose(ctx, 332, 440, pal.skin, 1, 'holding', handProp || 'kulhad', bm.handScale);
    } else {
      if (gesture === 'push') {
        const px = 342 + (isWalking ? Math.sin(u * Math.PI * 4) * 2.5 : 0);
        const py = 440 + (isWalking ? Math.cos(u * Math.PI * 4) * 1.5 : 0);
        drawArmStroke(ctx, `M280,396 Q306,436 ${px},${py}`, sleeveCol, pal.ink, bm.armOuter - 1, bm.armInner - 1);
        drawHandPose(ctx, px + 5, py, pal.skin, 1, 'holding', null, bm.handScale);
      } else {
        const fSwing = isWalking ? -contraArm * 26 : armSway;
        const fElbX = 276 + fSwing * 0.45 - 3;
        const fHandX = 284 + fSwing;
        const fHandY = 505 - (isWalking ? Math.abs(fSwing) * 0.14 : 0);
        drawArmStroke(ctx, `M280,396 Q${fElbX},452 ${fHandX},${fHandY}`, sleeveCol, pal.ink, bm.armOuter - 1, bm.armInner - 1);
        drawPath(ctx, `M279,405 Q${fElbX + 2},452 ${fHandX - 1},${fHandY - 6}`, null, 4.5, sleeveShade);
        drawHandPose(ctx, fHandX, fHandY + 8, pal.skin, 1, handPose, handProp, bm.handScale);
      }
    }
    ctx.restore();
  } else if (view === 'back' || view === 'three_quarter_back') {
    const is3QBack = view === 'three_quarter_back';
    const isWalkingBack = !isSitting && (walkSpeed > 0 || walkPhase !== null);
    const uBack = isWalkingBack ? (walkPhase !== null ? walkPhase : (t * walkSpeed * 0.5)) : null;
    const backBob = isWalkingBack ? evalWalkBob(uBack) * 1.45 : 0;
    const backPhase = isWalkingBack ? uBack * Math.PI * 2 : 0;
    const backSwayX = isWalkingBack && !is3QBack ? -Math.sin(backPhase) * 5.2 : 0;
    const backTilt = isWalkingBack && !is3QBack ? -Math.sin(backPhase) * 2.8 : 0;
    const camArmL = isWalkingBack ? Math.cos(backPhase) : 0;
    const camArmR = isWalkingBack ? -Math.cos(backPhase) : 0;

    if (isSitting) {
      drawFrontSeatedLegs(ctx, pal, { shorts: spec.shorts, outfit: spec.outfit, legWide: bm.legWide, in3D });
    } else {
      drawBackLegs(ctx, pal, { shorts: spec.shorts, outfit: spec.outfit, legWide: bm.legWide, in3D, walkU: uBack });
    }

    ctx.save();
    if (isSitting) {
      ctx.translate(0, 54);
    } else if (isWalkingBack) {
      ctx.translate(backSwayX, backBob);
      if (backTilt) {
        ctx.translate(283, 534);
        ctx.rotate((backTilt * Math.PI) / 180);
        ctx.translate(-283, -534);
      }
    }

    const drawBackWalkArm = (isL, camArm) => {
      const startX = isL ? bm.armLStart : bm.armRStart;
      const elbBase = isL ? bm.armLElb : bm.armRElb;
      const handBase = isL ? bm.armLHand : bm.armRHand;
      const dir = isL ? -1 : 1;
      const sc = 1.0 + camArm * 0.11;
      // Keep arms cleanly along the body sides (no chicken-wing flare or sudden snap!)
      const elbX = elbBase + dir * (camArm > 0 ? camArm * 3.5 : camArm * 1.5);
      const handX = handBase + dir * (camArm > 0 ? camArm * 4.5 : camArm * 2.0);
      const handY = 512 - Math.abs(camArm) * 11 - Math.max(0, camArm) * 5;
      const col = camArm > 0.05 ? sleeveCol : sleeveShade;
      const handCol = camArm > 0.05 ? pal.skin : pal.shade;
      drawArmStroke(ctx, `M${startX},395 Q${elbX},454 ${handX},${handY}`, col, pal.ink, bm.armOuter * sc, bm.armInner * sc);
      drawHandPose(ctx, handX, handY + 7 * sc, handCol, isL ? 1 : -1, 'relaxed', null, bm.handScale * sc);
    };

    if (gesture === 'push') {
      drawArmStroke(ctx, `M${bm.armLStart},395 Q${bm.armLStart - 16},430 ${bm.armLStart - 10},458`, sleeveShade, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, bm.armLStart - 10, 463, pal.shade, 1, 'holding', null, bm.handScale);
      drawArmStroke(ctx, `M${bm.armRStart},395 Q${bm.armRStart + 16},430 ${bm.armRStart + 10},458`, sleeveCol, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, bm.armRStart + 10, 463, pal.skin, -1, 'holding', null, bm.handScale);
    } else if (is3QBack && isWalkingBack) {
      // Far right arm anchored cleanly inside right chest contour (310) & stays visible along right flank!
      const farSw = contra3Q * 14;
      const fBase = 310;
      const fHandX = 324 + farSw * 0.85;
      const fElbX = 320 + farSw * 0.45;
      const fHandY = 506 - Math.abs(farSw) * 0.18;
      drawArmStroke(ctx, `M${fBase},398 Q${fElbX},452 ${fHandX},${fHandY}`, sleeveShade, pal.ink, bm.armOuter * 0.92, bm.armInner * 0.92);
      drawHandPose(ctx, fHandX, fHandY + 7, pal.shade, -1, 'relaxed', null, bm.handScale * 0.92);
    } else if (isWalkingBack) {
      // Both arms drawn smoothly behind torso for pure back walk (depth conveyed via scale + shade, zero Z-pop!)
      drawBackWalkArm(true, camArmL);
      drawBackWalkArm(false, camArmR);
    } else {
      drawArmStroke(ctx, `M${bm.armLStart},395 Q${bm.armLElb - armSway * 0.2},456 ${bm.armLHand - armSway * 0.2},512`, sleeveShade, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, bm.armLHand - armSway * 0.2, 518, pal.shade, 1, 'relaxed', null, bm.handScale);
      drawArmStroke(ctx, `M${bm.armRStart},395 Q${bm.armRElb + armSway * 0.2},456 ${bm.armRHand + armSway * 0.2},512`, sleeveCol, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, bm.armRHand + armSway * 0.2, 518, pal.skin, -1, 'relaxed', null, bm.handScale);
    }

    if (is3QBack) {
      draw3QTorso(ctx, pal, { bodyType: spec.bodyType, outfit: spec.outfit, dsSway: 0, isBack: true });
    } else {
      const backTwist = isWalkingBack ? Math.cos(backPhase) * 5.0 : 0;
      drawTorso(ctx, pal, { bodyType: spec.bodyType, outfit: spec.outfit, pxShift: backTwist, dsSway: 0, isBack: true });
    }

    // Near left arm in 3/4 Back Walk blended cleanly INSIDE left shoulder contour (256, 398)!
    if (is3QBack && isWalkingBack && gesture !== 'push') {
      const nearSw = -contra3Q * 22;
      const nBase = 256;
      const handX = 254 + nearSw;
      const elbX = 250 + nearSw * 0.45;
      const handY = 506 - Math.abs(nearSw) * 0.16;
      drawArmStroke(ctx, `M${nBase},398 Q${elbX},452 ${handX},${handY}`, sleeveCol, pal.ink, bm.armOuter * 0.96, bm.armInner * 0.96);
      drawHandPose(ctx, handX, handY + 7, pal.skin, 1, 'relaxed', null, bm.handScale * 0.96);
    }

    ctx.save();
    if (spec.headScale !== 1.0) {
      ctx.translate(283, 372);
      ctx.scale(spec.headScale, spec.headScale);
      ctx.translate(-283, -372);
    }
    const shape = getFaceShapePath(spec.faceShape);
    if (is3QBack) {
      draw3QBackHead(ctx, spec, pal);
    } else {
      if (shape) {
        drawEllipse(ctx, ...shape.earL, pal.shade, 4, pal.ink);
        drawEllipse(ctx, ...shape.earR, pal.skin, 4, pal.ink);
        drawPath(ctx, shape.d, pal.shade, 4.5, pal.ink);
      } else {
        drawEllipse(ctx, 216, 317, 10, 15, pal.shade, 4, pal.ink);
        drawEllipse(ctx, 350, 317, 10, 15, pal.skin, 4, pal.ink);
        ctx.beginPath();
        ctx.arc(283, 310, 68, 0, Math.PI * 2);
        ctx.fillStyle = pal.shade;
        ctx.fill();
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 4.5;
        ctx.stroke();
      }
      const hStyle = normHair(spec.hairStyle);
      if (hStyle === 'behen') {
        drawPath(ctx, 'M219,306 C216,252 246,225 283,225 C320,225 350,252 347,306 C350,342 344,368 332,378 Q283,384 234,378 C222,368 216,342 219,306 Z', pal.hair, 4.5, pal.ink);
      } else if (hStyle === 'mummy') {
        drawPath(ctx, 'M220,306 C216,252 246,224 283,224 C320,224 350,252 346,306 Q344,344 314,358 Q283,364 252,358 Q222,344 220,306 Z', pal.hair, 4.5, pal.ink);
        drawEllipse(ctx, 283, 356, 25, 22, pal.hair, 4.2, pal.ink);
      } else if (hStyle === 'seth' || hStyle === 'papa') {
        drawPath(ctx, 'M210,306 C209,250 240,224 283,224 C326,224 357,250 356,306 Q354,344 316,356 Q283,360 250,356 Q212,344 210,306 Z', pal.hair, 4.5, pal.ink);
      } else {
        drawPath(ctx, 'M215,310C212,252 245,228 290,228C337,228 354,262 353,300Q352,345 308,359L297,349L283,361L270,350L256,359Q215,345 215,310Z', pal.hair, 4.5, pal.ink);
      }
      drawEllipse(ctx, 285, 252, 36, 10, pal.hairHi, 0, null, -6);
    }
    ctx.restore();
    ctx.restore();
  } else {
    // ===== FRONT & 3/4 VIEW =====
    const is3Q = view === 'three_quarter';
    const isWalkingFront = !isSitting && (walkSpeed > 0 || walkPhase !== null);
    const uFront = isWalkingFront ? (walkPhase !== null ? walkPhase : (t * walkSpeed * 0.5)) : null;
    const frontBob = isWalkingFront ? evalWalkBob(uFront) * (is3Q ? 1.0 : 1.45) : 0;
    const rightActive = (isWave && !handProp) || Boolean(handProp) || gesture === 'hold' || gesture === 'explain' || gesture === 'point' || gesture === 'celebrate' || gesture === 'thinking' || gesture === 'push';

    const frontPhase = isWalkingFront ? uFront * Math.PI * 2 : 0;
    const frontSwayX = isWalkingFront && !is3Q ? -Math.sin(frontPhase) * 5.2 : 0;
    const frontTilt = isWalkingFront && !is3Q ? Math.sin(frontPhase) * 2.8 : 0;
    // Natural chest/shoulder counter-twist opposite to hip stride!
    const pxShift = (is3Q ? 6 : 0) + (isWalkingFront ? -Math.cos(frontPhase) * (is3Q ? 2.5 : 6.0) : 0);
    const zArmL = isWalkingFront ? -Math.cos(frontPhase) : 0;
    const zArmR = isWalkingFront ? Math.cos(frontPhase) : 0;
    const contra3QF = isWalkingFront ? Math.cos((uFront - 0.03) * Math.PI * 2) : 0;

    if (isSitting) {
    drawFrontSeatedLegs(ctx, pal, { shorts: spec.shorts, outfit: spec.outfit, legWide: bm.legWide, in3D });
    ctx.save();
    ctx.translate(0, 54);
  } else {
    drawFrontLegs(ctx, pal, weightShift, { shorts: spec.shorts, outfit: spec.outfit, legWide: bm.legWide, in3D, walkU: uFront });
    if (isWalkingFront) {
      ctx.save();
      ctx.translate(frontSwayX, frontBob);
      if (frontTilt) {
        ctx.translate(283, 534);
        ctx.rotate((frontTilt * Math.PI) / 180);
        ctx.translate(-283, -534);
      }
    }
  }

    // Clean back hair (mummy low bun / behen neat bob) behind torso/head
    if (spec.hairStyle === 'mummy' || spec.hairStyle === 'behen') {
      ctx.save();
      if (spec.headScale !== 1.0) {
        ctx.translate(283, 372);
        ctx.scale(spec.headScale, spec.headScale);
        ctx.translate(-283, -372);
      }
      drawBackHairBehindHead(ctx, spec.hairStyle, pal);
      ctx.restore();
    }

    const drawFrontWalkArm = (isL, zArm) => {
      const startX = isL ? bm.armLStart : bm.armRStart;
      const elbBase = isL ? bm.armLElb : bm.armRElb;
      const handBase = isL ? bm.armLHand : bm.armRHand;
      const dir = isL ? -1 : 1;
      const sc = 1.0 + zArm * 0.12;
      // Keep arms swinging naturally ALONG THE SIDES (never jabbing into hoodie pocket!)
      const elbX = elbBase + dir * (2 + zArm * 4.5);
      const handX = handBase + dir * (1 + zArm * 3.0);
      const handY = 514 - Math.max(0, zArm) * 14 - Math.max(0, -zArm) * 8;
      const col = zArm > 0.05 ? sleeveCol : sleeveShade;
      const handCol = zArm > 0.05 ? pal.skin : pal.shade;
      drawArmStroke(ctx, `M${startX},395 Q${elbX},454 ${handX},${handY}`, col, pal.ink, bm.armOuter * sc, bm.armInner * sc);
      drawHandPose(ctx, handX, handY + 7 * sc, handCol, isL ? 1 : -1, isL ? 'relaxed' : handPose, null, bm.handScale * sc);
    };

    // Left arm (behind torso in idle, or far/back-swinging arm)
    if (gesture === 'celebrate') {
      const lcy = 326 - Math.abs(Math.sin(t * 7)) * 12;
      drawArmStroke(ctx, `M${bm.armLStart},395 Q${bm.armLStart - 34},364 ${bm.armLStart - 52},${lcy}`, sleeveShade, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, bm.armLStart - 54, lcy - 7, pal.shade, 1, 'relaxed', null, bm.handScale);
    } else if (gesture === 'push') {
      // Left arm drawn in front push block below
    } else if (isWalkingFront) {
      drawFrontWalkArm(true, zArmL);
    } else {
      drawArmStroke(ctx, `M${bm.armLStart},395 Q${bm.armLElb - armSway * 0.35},456 ${bm.armLHand - armSway * 0.35},512`, sleeveShade, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, bm.armLHand - armSway * 0.35, 519, pal.shade, 1, 'relaxed', null, bm.handScale);
    }

    // Right arm (behind torso in idle, or far arm in 3/4 walk)
    if (!rightActive) {
      if (is3Q && isWalkingFront) {
        // Far right arm anchored cleanly inside right chest contour (310) & stays visible along right flank!
        const farSw = contra3QF * 14;
        const fBase = 310;
        const fHandX = 324 + farSw * 0.85;
        const fElbX = 320 + farSw * 0.45;
        const fHandY = 506 - Math.abs(farSw) * 0.18;
        drawArmStroke(ctx, `M${fBase},398 Q${fElbX},452 ${fHandX},${fHandY}`, sleeveShade, pal.ink, bm.armOuter * 0.92, bm.armInner * 0.92);
        drawHandPose(ctx, fHandX, fHandY + 7, pal.shade, -1, handPose, null, bm.handScale * 0.92);
      } else if (isWalkingFront) {
        drawFrontWalkArm(false, zArmR);
      } else {
        drawArmStroke(ctx, `M${bm.armRStart},395 Q${bm.armRElb + armSway * 0.35},456 ${bm.armRHand + armSway * 0.35},512`, sleeveCol, pal.ink, bm.armOuter, bm.armInner);
        drawHandPose(ctx, bm.armRHand + armSway * 0.35, 519, pal.skin, -1, handPose, null, bm.handScale);
      }
    }

    if (is3Q && isWalkingFront) {
      draw3QTorso(ctx, pal, { bodyType: spec.bodyType, outfit: spec.outfit, dsSway, isBack: false });
    } else {
      drawTorso(ctx, pal, { bodyType: spec.bodyType, outfit: spec.outfit, pxShift, dsSway, isBack: false });
    }

    // Near arm in 3/4 Front Walk blended cleanly INSIDE left shoulder contour (256, 398) — NEVER covers pocket!
    if (is3Q && isWalkingFront && gesture !== 'celebrate') {
      const nearSw = -contra3QF * 20;
      const nBase = 256;
      const handX = 252 + (nearSw > 0 ? nearSw * 0.72 : nearSw * 0.95);
      const elbX = 248 + nearSw * 0.42;
      const handY = 506 - Math.abs(nearSw) * 0.16;
      drawArmStroke(ctx, `M${nBase},398 Q${elbX},452 ${handX},${handY}`, sleeveCol, pal.ink, bm.armOuter * 0.96, bm.armInner * 0.96);
      drawHandPose(ctx, handX, handY + 7, pal.skin, 1, 'relaxed', null, bm.handScale * 0.96);
    }

    // Active right arm (wave / hold prop / explain)
    if (isWave && !handProp) {
      const wx = bm.armRStart + 44 + waveOsc * 0.55;
      const wy = 413 - Math.abs(waveOsc) * 0.45;
      drawArmStroke(ctx, `M${bm.armRStart},395 Q${bm.armRStart + 26},448 ${wx},${wy}`, sleeveCol, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, wx, wy - 9, pal.skin, -1, 'relaxed', null, bm.handScale);
    } else if (handProp || gesture === 'hold') {
      const hx = bm.armRStart + 34;
      const hy = 446 + Math.sin(t * 2.6) * 2;
      drawArmStroke(ctx, `M${bm.armRStart},395 Q${bm.armRStart + 24},452 ${hx},${hy}`, sleeveCol, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, hx, hy - 4, pal.skin, -1, 'holding', handProp || 'kulhad', bm.handScale);
    } else if (gesture === 'explain') {
      const ex = bm.armRStart + 36;
      const ey = 436 + Math.sin(t * 4.2) * 3.5;
      drawArmStroke(ctx, `M${bm.armRStart},395 Q${bm.armRStart + 18},446 ${ex},${ey}`, sleeveCol, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, ex, ey - 7, pal.skin, -1, 'relaxed', null, bm.handScale);
    } else if (gesture === 'point') {
      const pxEnd = bm.armRStart + 66;
      const pyEnd = 402 + Math.sin(t * 2.5) * 1.5;
      drawArmStroke(ctx, `M${bm.armRStart},395 Q${bm.armRStart + 34},398 ${pxEnd},${pyEnd}`, sleeveCol, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, pxEnd + 6, pyEnd, pal.skin, -1, 'relaxed', null, bm.handScale);
    } else if (gesture === 'celebrate') {
      const rcy = 326 - Math.abs(Math.sin(t * 7)) * 12;
      drawArmStroke(ctx, `M${bm.armRStart},395 Q${bm.armRStart + 34},364 ${bm.armRStart + 52},${rcy}`, sleeveCol, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, bm.armRStart + 54, rcy - 7, pal.skin, -1, 'relaxed', null, bm.handScale);
    } else if (gesture === 'thinking') {
      // Drawn after head below so chin-resting hand sits cleanly in front of jawline
    } else if (gesture === 'push') {
      // Both arms forward gripping a cart handle cleanly
      drawArmStroke(ctx, `M${bm.armLStart},395 Q${bm.armLStart - 16},432 ${bm.armLStart + 8},456`, sleeveShade, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, bm.armLStart + 10, 459, pal.shade, 1, 'holding', null, bm.handScale);
      drawArmStroke(ctx, `M${bm.armRStart},395 Q${bm.armRStart + 16},432 ${bm.armRStart - 8},456`, sleeveCol, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, bm.armRStart - 10, 459, pal.skin, -1, 'holding', null, bm.handScale);
    }

    // Head (zero neck!)
    ctx.save();
    ctx.translate(283, 372);
    if (headNod) ctx.rotate((headNod * Math.PI) / 180);
    if (spec.headScale !== 1.0) ctx.scale(spec.headScale, spec.headScale);
    ctx.translate(-283, -372);
    drawHeroHead(ctx, {
      mood: emotion,
      ears: is3Q ? 1 : 2,
      turn: is3Q,
      headTurn,
      blink,
      lookX,
      lookY,
      viseme,
      mouthOpen,
      browBounce: animated && (mouthOpen > 0.5 || emotion === 'shocked') ? -2.5 : 0,
      closeUp,
      fx,
      t,
      pal,
      hairStyle: spec.hairStyle,
      faceShape: spec.faceShape,
      mustache: spec.mustache,
      glasses: spec.glasses,
      eyelashes: spec.eyelashes,
    });
    ctx.restore();
    if (gesture === 'thinking') {
      const ty = 372 + Math.sin(t * 2.4) * 2.0;
      const tx = bm.armRStart - 24;
      drawArmStroke(ctx, `M${bm.armRStart},395 Q${bm.armRStart + 24},428 ${tx},${ty}`, sleeveCol, pal.ink, bm.armOuter, bm.armInner);
      drawHandPose(ctx, tx - 3, ty - 4, pal.skin, -1, 'relaxed', null, bm.handScale);
    }
  }

  if ((isSitting || (walkSpeed > 0 || walkPhase !== null)) && view !== 'side' && view !== 'back' && view !== 'three_quarter_back') ctx.restore();
  ctx.restore();
}

/**
 * Automatic 3D View Selector for Walking / Moving Characters:
 * Prevents characters from staring awkwardly at the camera while moving away or sideways!
 */
export function autoViewForMotion(charPos, moveDir, camPos) {
  const mx = moveDir.x || 0, mz = moveDir.z || 0;
  const mLen = Math.hypot(mx, mz);
  if (mLen < 1e-4) return { view: 'three_quarter', facing: 'right' };
  const vx = mx / mLen, vz = mz / mLen;
  // Vector from camera to character (in XZ plane)
  const cx = charPos.x - camPos.x, cz = charPos.z - camPos.z;
  const cLen = Math.hypot(cx, cz) || 1;
  const fx = cx / cLen, fz = cz / cLen;
  // dot > 0 => moving away from camera; dot < 0 => moving toward camera
  const dot = vx * fx + vz * fz;
  // screen-right vector = (-fz, fx)
  const rightDot = vx * (-fz) + vz * fx;
  const facing = rightDot >= 0 ? 'right' : 'left';
  if (dot > 0.80) return { view: 'back', facing };
  if (dot > 0.35) return { view: 'three_quarter_back', facing };
  if (dot < -0.80) return { view: 'front', facing };
  if (dot < -0.35) return { view: 'three_quarter', facing };
  return { view: 'side', facing };
}


/**
 * Three.js Billboard / Character Plane Factory (ready for Tesla T4 GPU Scenes!)
 */
export function createChar2DMesh(THREE, archetypeKeyOrSpec = 'hero', height = 1.65, opts = {}) {
  const spec = resolveSpec(archetypeKeyOrSpec);
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace; // Raw sRGB passthrough into post-OutputPass sRGB buffer (exact hex!)
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  // Character raw height (y=228..702 => 474px * RIG_SCALE 2.68 = 1270px) is ~79.4% of CANVAS_H (1600px).
  // Compensate plane height so `height = 1.65` renders at a TRUE 1.65m visual height against 3D furniture!
  const planeH = height / 0.794;
  const width = planeH * (CANVAS_W / CANVAS_H);
  const geom = new THREE.PlaneGeometry(width, planeH);
  geom.translate(0, planeH * (SOLE_Y / CANVAS_H) - planeH * 0.5, 0);

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: (typeof opts.tint === 'string' ? new THREE.Color().setStyle(opts.tint, THREE.NoColorSpace) : new THREE.Color().setHex(opts.tint ?? 0xffffff, THREE.NoColorSpace)),
    transparent: true,
    alphaTest: 0.05,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = `char2d_${spec.name || 'custom'}`;
  mesh.castShadow = false; // shadow lives cleanly inside charScene (zero worldScene depth-wall / GTAO box!)

  // Soft 3D ground contact shadow disc right beneath feet
  const shC = document.createElement('canvas');
  shC.width = 128; shC.height = 128;
  const shCtx = shC.getContext('2d');
  const shGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(18, 14, 10, 0.34)');
  shGrad.addColorStop(0.55, 'rgba(18, 14, 10, 0.14)');
  shGrad.addColorStop(1, 'rgba(18, 14, 10, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const shTex = new THREE.CanvasTexture(shC);
  const shGeo = new THREE.PlaneGeometry(height * 0.42, height * 0.24);
  shGeo.rotateX(-Math.PI / 2);
  const shMat = new THREE.MeshBasicMaterial({
    map: shTex,
    transparent: true,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shGeo, shMat);
  contactShadow.position.y = 0.008;
  contactShadow.name = `contactShadow_${spec.name || 'custom'}`;

  // Slanted character-shaped cutout shadow on the floor INSIDE charScene (zero GTAO box, zero depth-wall!)
  const projMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: new THREE.Color('#14100d'),
    transparent: true,
    opacity: opts.shadowOpacity ?? 0.20,
    alphaTest: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const castCutoutShadow = new THREE.Mesh(geom, projMat);
  castCutoutShadow.name = `castShadow_${spec.name || 'custom'}`;
  castCutoutShadow.position.y = 0.011;
  castCutoutShadow.rotation.order = 'YXZ';
  castCutoutShadow.rotation.x = -Math.PI / 2 + 0.002;
  castCutoutShadow.rotation.y = opts.shadowAngle ?? -0.58; // leans gently away from key light
  castCutoutShadow.scale.set(1.0, 0.68, 1.0);

  const group = new THREE.Group();
  group.name = `charGroup_${spec.name || 'custom'}`;
  group.add(contactShadow);
  group.add(castCutoutShadow);
  group.add(mesh);

  const _wp = new THREE.Vector3();
  const _cp = new THREE.Vector3();

  // Cylindrical Y-axis billboard: keeps 2D plane facing curved cameras without tilting upward
  function faceCamera(camera) {
    group.getWorldPosition(_wp);
    camera.getWorldPosition(_cp);
    mesh.rotation.y = Math.atan2(_cp.x - _wp.x, _cp.z - _wp.z);
  }

  // Blend 2D character subtly with 3D scene lighting mood (e.g., sunset '#ffe4c9', night '#b9ccf0')
  function setTint(hexOrColor) {
    if (typeof hexOrColor === 'string') mat.color.setStyle(hexOrColor, THREE.NoColorSpace);
    else if (typeof hexOrColor === 'number') mat.color.setHex(hexOrColor, THREE.NoColorSpace);
    else mat.color.copy(hexOrColor);
  }

  function update(state = {}) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    drawChar2D(ctx, spec, { in3D: true, ...state });
    tex.needsUpdate = true;
  }

  update({ view: 'front', emotion: 'happy', t: 0, in3D: true });
  return { group, mesh, contactShadow, castCutoutShadow, update, faceCamera, setTint, canvas, tex, spec };
}
