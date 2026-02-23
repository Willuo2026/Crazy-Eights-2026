/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  RotateCcw, 
  Trophy, 
  Frown, 
  Hand as HandIcon, 
  Layers, 
  ChevronRight,
  Info,
  X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Card, Suit, GameStatus, GameState } from './types';
import { 
  SUITS, 
  SUIT_SYMBOLS, 
  SUIT_COLORS, 
  createDeck, 
  shuffle 
} from './constants';

// --- Components ---

const PlayingCard = ({ 
  card, 
  isFaceDown = false, 
  onClick, 
  isPlayable = false,
  className = "" 
}: { 
  card?: Card; 
  isFaceDown?: boolean; 
  onClick?: () => void;
  isPlayable?: boolean;
  className?: string;
}) => {
  if (isFaceDown) {
    return (
      <div 
        className={`w-20 h-28 sm:w-24 sm:h-36 bg-indigo-600 rounded-lg border-2 border-white flex items-center justify-center card-shadow ${className}`}
      >
        <div className="w-12 h-20 sm:w-16 sm:h-28 border border-indigo-400/30 rounded flex items-center justify-center">
          <Layers className="text-indigo-200/50 w-8 h-8" />
        </div>
      </div>
    );
  }

  if (!card) return null;

  const colorClass = SUIT_COLORS[card.suit];

  return (
    <motion.div
      whileHover={isPlayable ? { y: -10, scale: 1.05 } : {}}
      whileTap={isPlayable ? { scale: 0.95 } : {}}
      onClick={onClick}
      className={`
        w-20 h-28 sm:w-24 sm:h-36 bg-white rounded-lg border border-slate-200 flex flex-col p-2 relative cursor-pointer card-shadow select-none
        ${isPlayable ? 'ring-2 ring-indigo-500 ring-offset-2' : ''}
        ${className}
      `}
    >
      <div className={`text-sm sm:text-base font-bold flex flex-col items-center leading-none ${colorClass}`}>
        <span>{card.rank}</span>
        <span className="text-xs sm:text-sm">{SUIT_SYMBOLS[card.suit]}</span>
      </div>
      
      <div className={`absolute inset-0 flex items-center justify-center text-2xl sm:text-4xl ${colorClass}`}>
        {SUIT_SYMBOLS[card.suit]}
      </div>

      <div className={`absolute bottom-2 right-2 text-sm sm:text-base font-bold flex flex-col items-center leading-none rotate-180 ${colorClass}`}>
        <span>{card.rank}</span>
        <span className="text-xs sm:text-sm">{SUIT_SYMBOLS[card.suit]}</span>
      </div>
    </motion.div>
  );
};

const SuitSelector = ({ onSelect }: { onSelect: (suit: Suit) => void }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl text-center"
      >
        <h2 className="text-2xl font-display font-bold mb-6">Choose a New Suit</h2>
        <div className="grid grid-cols-2 gap-4">
          {SUITS.map((suit) => (
            <button
              key={suit}
              onClick={() => onSelect(suit)}
              className={`
                flex flex-col items-center justify-center p-6 rounded-xl border-2 border-slate-100 hover:border-indigo-500 hover:bg-indigo-50 transition-all group
                ${SUIT_COLORS[suit]}
              `}
            >
              <span className="text-4xl mb-2 group-hover:scale-125 transition-transform">
                {SUIT_SYMBOLS[suit]}
              </span>
              <span className="text-sm font-semibold uppercase tracking-wider text-slate-600">
                {suit}
              </span>
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

const GameOverModal = ({ status, onRestart }: { status: GameStatus; onRestart: () => void }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white rounded-3xl p-10 max-w-md w-full shadow-2xl text-center"
      >
        <div className="mb-6 flex justify-center">
          {status === 'won' ? (
            <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center">
              <Trophy className="w-10 h-10 text-yellow-600" />
            </div>
          ) : (
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center">
              <Frown className="w-10 h-10 text-slate-600" />
            </div>
          )}
        </div>
        
        <h2 className="text-4xl font-display font-bold mb-2">
          {status === 'won' ? 'Victory!' : 'Game Over'}
        </h2>
        <p className="text-slate-500 mb-8">
          {status === 'won' 
            ? 'Incredible! You cleared all your cards.' 
            : 'The AI beat you this time. Want to try again?'}
        </p>

        <button
          onClick={onRestart}
          className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold text-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-5 h-5" />
          Play Again
        </button>
      </motion.div>
    </div>
  );
};

const StartScreen = ({ onStart, onShowRules }: { onStart: () => void; onShowRules: () => void }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 felt-bg overflow-hidden">
      {/* Decorative Floating Cards */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ 
              x: Math.random() * 100 - 50 + '%', 
              y: '110%', 
              rotate: Math.random() * 360 
            }}
            animate={{ 
              y: '-20%', 
              rotate: Math.random() * 360 + 360 
            }}
            transition={{ 
              duration: 15 + Math.random() * 10, 
              repeat: Infinity, 
              ease: "linear",
              delay: i * 2
            }}
            className="absolute"
          >
            <div className="w-24 h-36 bg-white/10 border border-white/20 rounded-xl" />
          </motion.div>
        ))}
      </div>

      <motion.div 
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="relative z-10 max-w-2xl w-full text-center"
      >
        <div className="inline-block mb-8">
          <motion.div 
            animate={{ rotate: [0, -5, 5, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="w-24 h-24 sm:w-32 sm:h-32 bg-white rounded-3xl shadow-2xl flex items-center justify-center text-indigo-600 text-5xl sm:text-7xl font-display font-black mx-auto"
          >
            8
          </motion.div>
        </div>

        <h1 className="text-6xl sm:text-8xl font-display font-black text-white mb-4 tracking-tighter drop-shadow-2xl">
          CRAZY<br />EIGHTS
        </h1>
        
        <p className="text-white/70 text-lg sm:text-xl mb-12 font-medium max-w-md mx-auto">
          The classic card game of matching suits and ranks. 
          Can you beat the AI?
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <button
            onClick={onStart}
            className="group relative px-12 py-5 bg-white text-indigo-600 rounded-2xl font-display font-black text-2xl shadow-xl hover:shadow-indigo-500/20 hover:-translate-y-1 transition-all w-full sm:w-auto overflow-hidden"
          >
            <span className="relative z-10">START GAME</span>
            <div className="absolute inset-0 bg-indigo-50 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
          </button>
          
          <button
            onClick={onShowRules}
            className="px-8 py-5 bg-white/10 backdrop-blur-md text-white border border-white/20 rounded-2xl font-display font-bold text-xl hover:bg-white/20 transition-all w-full sm:w-auto"
          >
            HOW TO PLAY
          </button>
        </div>

        <div className="mt-16 flex justify-center gap-8 text-white/40 text-xs font-mono uppercase tracking-[0.3em]">
          <span>Single Player</span>
          <span>•</span>
          <span>Standard 52 Deck</span>
        </div>
      </motion.div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [lastAction, setLastAction] = useState<string>("");
  const [isStarted, setIsStarted] = useState(false);

  const initGame = useCallback(() => {
    const fullDeck = shuffle(createDeck());
    const playerHand = fullDeck.splice(0, 8);
    const aiHand = fullDeck.splice(0, 8);
    
    // Ensure first card isn't an 8 for simplicity, though rules vary
    let firstCardIndex = 0;
    while (fullDeck[firstCardIndex].rank === '8') {
      firstCardIndex++;
    }
    const discardPile = [fullDeck.splice(firstCardIndex, 1)[0]];
    
    setGameState({
      deck: fullDeck,
      discardPile,
      playerHand,
      aiHand,
      currentSuit: discardPile[0].suit,
      turn: 'player',
      status: 'playing',
      selectingSuit: false,
    });
    setLastAction("Game started! Your turn.");
    setIsStarted(true);
  }, []);

  // Initial setup without starting the game logic
  useEffect(() => {
    const fullDeck = createDeck();
    setGameState({
      deck: fullDeck,
      discardPile: [],
      playerHand: [],
      aiHand: [],
      currentSuit: 'hearts',
      turn: 'player',
      status: 'playing',
      selectingSuit: false,
    });
  }, []);

  const isCardPlayable = useCallback((card: Card, state: GameState) => {
    if (state.discardPile.length === 0) return false;
    const topCard = state.discardPile[state.discardPile.length - 1];
    return card.rank === '8' || card.suit === state.currentSuit || card.rank === topCard.rank;
  }, []);

  const checkWin = (hand: Card[], player: 'player' | 'ai') => {
    if (hand.length === 0) {
      if (player === 'player') {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
      setGameState(prev => prev ? { ...prev, status: player === 'player' ? 'won' : 'lost' } : null);
      return true;
    }
    return false;
  };

  const playCard = (cardId: string) => {
    if (!gameState || gameState.turn !== 'player' || gameState.status !== 'playing' || gameState.selectingSuit) return;

    const cardIndex = gameState.playerHand.findIndex(c => c.id === cardId);
    const card = gameState.playerHand[cardIndex];

    if (!isCardPlayable(card, gameState)) return;

    const newHand = gameState.playerHand.filter(c => c.id !== cardId);
    const newDiscard = [...gameState.discardPile, card];
    
    if (checkWin(newHand, 'player')) return;

    if (card.rank === '8') {
      setGameState(prev => prev ? {
        ...prev,
        playerHand: newHand,
        discardPile: newDiscard,
        selectingSuit: true,
      } : null);
      setLastAction("You played an 8! Choose a suit.");
    } else {
      setGameState(prev => prev ? {
        ...prev,
        playerHand: newHand,
        discardPile: newDiscard,
        currentSuit: card.suit,
        turn: 'ai',
      } : null);
      setLastAction(`You played ${card.rank} of ${card.suit}. AI's turn.`);
    }
  };

  const drawCard = () => {
    if (!gameState || gameState.turn !== 'player' || gameState.status !== 'playing' || gameState.selectingSuit) return;

    if (gameState.deck.length === 0) {
      setLastAction("Deck is empty! Skipping turn.");
      setGameState(prev => prev ? { ...prev, turn: 'ai' } : null);
      return;
    }

    const newDeck = [...gameState.deck];
    const drawnCard = newDeck.pop()!;
    const newHand = [...gameState.playerHand, drawnCard];

    setGameState(prev => prev ? {
      ...prev,
      deck: newDeck,
      playerHand: newHand,
    } : null);
    setLastAction("You drew a card.");
  };

  const handleSuitSelect = (suit: Suit) => {
    setGameState(prev => prev ? {
      ...prev,
      currentSuit: suit,
      selectingSuit: false,
      turn: 'ai',
    } : null);
    setLastAction(`Suit changed to ${suit}. AI's turn.`);
  };

  // AI Logic
  useEffect(() => {
    if (gameState?.turn === 'ai' && gameState.status === 'playing') {
      const timer = setTimeout(() => {
        const playableIndex = gameState.aiHand.findIndex(c => isCardPlayable(c, gameState));
        
        if (playableIndex !== -1) {
          const card = gameState.aiHand[playableIndex];
          const newHand = gameState.aiHand.filter((_, i) => i !== playableIndex);
          const newDiscard = [...gameState.discardPile, card];

          if (checkWin(newHand, 'ai')) return;

          if (card.rank === '8') {
            // AI logic for choosing suit: pick the suit it has most of
            const suitCounts: Record<Suit, number> = { hearts: 0, diamonds: 0, clubs: 0, spades: 0 };
            newHand.forEach(c => suitCounts[c.suit]++);
            const bestSuit = (Object.keys(suitCounts) as Suit[]).reduce((a, b) => suitCounts[a] > suitCounts[b] ? a : b);

            setGameState(prev => prev ? {
              ...prev,
              aiHand: newHand,
              discardPile: newDiscard,
              currentSuit: bestSuit,
              turn: 'player',
            } : null);
            setLastAction(`AI played an 8 and chose ${bestSuit}. Your turn.`);
          } else {
            setGameState(prev => prev ? {
              ...prev,
              aiHand: newHand,
              discardPile: newDiscard,
              currentSuit: card.suit,
              turn: 'player',
            } : null);
            setLastAction(`AI played ${card.rank} of ${card.suit}. Your turn.`);
          }
        } else {
          // AI draws
          if (gameState.deck.length > 0) {
            const newDeck = [...gameState.deck];
            const drawnCard = newDeck.pop()!;
            const newHand = [...gameState.aiHand, drawnCard];
            
            setGameState(prev => prev ? {
              ...prev,
              deck: newDeck,
              aiHand: newHand,
              turn: 'player', // In some rules you can play after drawing, here we skip
            } : null);
            setLastAction("AI drew a card and skipped. Your turn.");
          } else {
            setGameState(prev => prev ? { ...prev, turn: 'player' } : null);
            setLastAction("AI couldn't play and deck is empty. Your turn.");
          }
        }
      }, 1500);

      return () => clearTimeout(timer);
    }
  }, [gameState?.turn, gameState?.status, isCardPlayable]);

  if (!gameState) return null;

  return (
    <div className="min-h-screen flex flex-col overflow-hidden">
      <AnimatePresence>
        {!isStarted && (
          <StartScreen 
            onStart={initGame} 
            onShowRules={() => setShowRules(true)} 
          />
        )}
      </AnimatePresence>
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-display font-bold text-xl">
            8
          </div>
          <h1 className="text-xl font-display font-bold tracking-tight hidden sm:block">Crazy Eights</h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg text-sm font-medium text-slate-600">
            <HandIcon className="w-4 h-4" />
            <span>AI: {gameState.aiHand.length}</span>
          </div>
          <button 
            onClick={() => setShowRules(true)}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
          >
            <Info className="w-5 h-5 text-slate-500" />
          </button>
          <button 
            onClick={initGame}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
          >
            <RotateCcw className="w-5 h-5 text-slate-500" />
          </button>
        </div>
      </header>

      {/* Game Board */}
      <main className="flex-1 relative flex flex-col p-4 sm:p-8 gap-8 felt-bg overflow-hidden">
        {/* AI Hand */}
        <div className="flex justify-center h-28 sm:h-36">
          <div className="flex -space-x-12 sm:-space-x-16">
            {gameState.aiHand.map((_, i) => (
              <motion.div
                key={`ai-card-${i}`}
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                <PlayingCard isFaceDown className="rotate-180" />
              </motion.div>
            ))}
          </div>
        </div>

        {/* Center Area */}
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <div className="flex items-center gap-8 sm:gap-16">
            {/* Draw Pile */}
            <div className="relative group">
              <div className="absolute inset-0 bg-indigo-900/20 rounded-lg blur-xl group-hover:bg-indigo-900/40 transition-all" />
              <PlayingCard 
                isFaceDown 
                onClick={drawCard}
                className={`
                  relative z-10 transition-transform 
                  ${gameState.turn === 'player' && !gameState.selectingSuit ? 'hover:-translate-y-1 cursor-pointer' : 'opacity-80'}
                `}
              />
              <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-white/60 text-xs font-mono uppercase tracking-widest">
                {gameState.deck.length} Cards
              </div>
            </div>

            {/* Discard Pile */}
            <div className="relative">
              <AnimatePresence mode="popLayout">
                {gameState.discardPile.length > 0 && (
                  <motion.div
                    key={gameState.discardPile[gameState.discardPile.length - 1].id}
                    initial={{ scale: 0.8, opacity: 0, x: -50 }}
                    animate={{ scale: 1, opacity: 1, x: 0 }}
                    className="relative z-10"
                  >
                    <PlayingCard card={gameState.discardPile[gameState.discardPile.length - 1]} />
                  </motion.div>
                )}
              </AnimatePresence>
              
              {/* Current Suit Indicator */}
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 flex flex-col items-center">
                <span className="text-[10px] text-white/50 uppercase tracking-[0.2em] mb-1">Current Suit</span>
                <div className={`text-3xl ${SUIT_COLORS[gameState.currentSuit]} drop-shadow-md bg-white/10 backdrop-blur-sm w-10 h-10 rounded-full flex items-center justify-center`}>
                  {SUIT_SYMBOLS[gameState.currentSuit]}
                </div>
              </div>
            </div>
          </div>

          {/* Action Message */}
          <div className="bg-black/20 backdrop-blur-md px-6 py-2 rounded-full border border-white/10">
            <p className="text-white/90 text-sm font-medium flex items-center gap-2">
              <ChevronRight className="w-4 h-4 text-indigo-400" />
              {lastAction}
            </p>
          </div>
        </div>

        {/* Player Hand */}
        <div className="flex flex-col items-center gap-4">
          <div className="flex flex-wrap justify-center gap-2 sm:gap-4 max-w-5xl">
            <AnimatePresence>
              {gameState.playerHand.map((card) => (
                <motion.div
                  key={card.id}
                  layout
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -100, opacity: 0, scale: 0.5 }}
                >
                  <PlayingCard 
                    card={card} 
                    isPlayable={gameState.turn === 'player' && isCardPlayable(card, gameState)}
                    onClick={() => playCard(card.id)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          
          <div className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-lg text-sm font-medium text-white/80">
            <HandIcon className="w-4 h-4" />
            <span>Your Hand: {gameState.playerHand.length} cards</span>
          </div>
        </div>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {gameState.selectingSuit && (
          <SuitSelector onSelect={handleSuitSelect} />
        )}
        {gameState.status !== 'playing' && (
          <GameOverModal status={gameState.status} onRestart={initGame} />
        )}
        {showRules && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-2xl p-8 max-w-lg w-full shadow-2xl relative"
            >
              <button 
                onClick={() => setShowRules(false)}
                className="absolute top-4 right-4 p-2 hover:bg-slate-100 rounded-full"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
              <h2 className="text-2xl font-display font-bold mb-4">How to Play</h2>
              <ul className="space-y-3 text-slate-600 text-sm sm:text-base text-left">
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center flex-shrink-0 font-bold">1</span>
                  <span>Match the top card's <strong>Suit</strong> or <strong>Rank</strong>.</span>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center flex-shrink-0 font-bold">2</span>
                  <span><strong>8s are Wild!</strong> Play them anytime to change the current suit.</span>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center flex-shrink-0 font-bold">3</span>
                  <span>If you can't play, you must <strong>Draw</strong> from the deck.</span>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center flex-shrink-0 font-bold">4</span>
                  <span>The first player to empty their hand <strong>Wins</strong>!</span>
                </li>
              </ul>
              <button
                onClick={() => setShowRules(false)}
                className="mt-8 w-full py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors"
              >
                Got it!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
