import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Chess } from 'chess.js';

const socket = io('http://localhost:8080');

function ChessBoard() {
    const [chess] = useState(new Chess());
    const [board, setBoard] = useState(chess.board());
    const [playerRole, setPlayerRole] = useState(null);
    const [sourceSquare, setSourceSquare] = useState(null);
    const [draggedPiece, setDraggedPiece] = useState(null);
    const [roomId, setRoomId] = useState("");
    const [playerMessage, setPlayerMessage] = useState("Waiting for opponent...");
    const [checkMate,setCheckMate] = useState(false);
    // console.log(Chess);                                                 
    
    useEffect(() => {
        // Handle role assignment
        socket.on('playerRole', (role) => {
            setPlayerRole(role);
            setPlayerMessage(role === "w" ? "You are White" : "You are Black");
        });

        // Start game
        socket.on('startGame', ({ roomId }) => {
            setPlayerMessage("Game started!");
            setRoomId(roomId);
        });

        // Update board on move
        socket.on('move', (move) => {
            chess.move(move);
            setBoard(chess.board());
        });

        // Handle invalid move
        socket.on('invalidMove', (move) => {
            alert(`Invalid move!`);
        });

        socket.on("checkmate",(data) => {
            console.log("chess mate ho gys ");
            
            setCheckMate(data)
        })
        socket.on("check",(data) => {
            console.log("check");
            
            console.log("chess ho gys ");
        })
        socket.on("stalemate",(data) => {
            console.log("stalemate ho gys ");
        })
        socket.on("gameOver",(data) => {
            console.log("gameOver ho gys ");
        })
        // Handle game over
        socket.on("clear", (message) => {
            alert(message);
            chess.reset(); // Reset the chess instance
            setBoard(chess.board()); // Reset the board state
            setPlayerMessage("Waiting for opponent..."); // Reset message
            setPlayerRole(null); // Reset player role
            setRoomId(""); // Clear room ID
        });

        // Cleanup function
        return () => {
            socket.off('playerRole');
            socket.off('startGame');
            socket.off('move');
            socket.off('invalidMove');
            socket.off('clear'); // Remove listener for clear event
        };
    }, [chess]);

    const handleDragStart = (e, square, source) => {
        if (playerRole === square.color) {
            setDraggedPiece(square.piece);
            setSourceSquare(source);
        }
    };

    const handleDrop = (e,targetSquare) => {
        e.preventDefault();
        console.log(targetSquare);
        
        if (sourceSquare) {
            const movement = {
                from: `${String.fromCharCode(97 + sourceSquare.col)}${8 - sourceSquare.row}`,
                to: `${String.fromCharCode(97 + targetSquare.col)}${8 - targetSquare.row}`,
                promotion: 'q', // Always promote to a queen for simplicity
            };
            const move = {
                move: movement,
                roomId: roomId,
            };
            socket.emit("move", move);
        }
        setDraggedPiece(null);
        setSourceSquare(null);
    };


    const handlePieceClick = (square, source) => {
        if (playerRole === square.color) {
            setDraggedPiece(square.type);
            setSourceSquare(source);
            console.log("Piece dragged:", square.type);
        }
    };

    const handleSquareClick = (targetSquare) => {
        if (sourceSquare && (sourceSquare.row !== targetSquare.row || sourceSquare.col !== targetSquare.col)) {
            const movement = {
                from: `${String.fromCharCode(97 + sourceSquare.col)}${8 - sourceSquare.row}`,
                to: `${String.fromCharCode(97 + targetSquare.col)}${8 - targetSquare.row}`,
                promotion: 'q', // Always promote to a queen for simplicity
            };
            const move = {
                move: movement,
                roomId: roomId,
            };
            console.log("Emitting move:", move);
            socket.emit("move", move);
        } else {
            console.log("Invalid move: from and to squares are the same.");
        }

        setDraggedPiece(null);
        setSourceSquare(null);
    };
    const getBgColor = (square,rowIndex,squareIndex) => {
        if((rowIndex + squareIndex) % 2 === 0){
            return 'bg-[#FBE3C9]';
        }else if(square && square.type === 'k' && checkMate){
            return 'bg-red-900';
        }else{
            return 'bg-[#D7471F]'
        }
    }

    const getPieceUnicode = (piece) => {
        const unicodePieces = {
            p: "♙", r: "♖", n: "♘", b: "♗", q: "♕", k: "♔",
            P: "♟", R: "♜", N: "♞", B: "♝", Q: "♛", K: "♚",
        };
        return unicodePieces[piece.type] || "";
    };
    console.log(board[6][1].color);
     
    return (
        <div className="chess-board w-full h-screen bg-zinc-900 flex flex-col items-center justify-center">
            <h1 className='text-zinc-300'>{playerMessage}</h1>
            <div className='w-96 h-96 bg-red-400 custom-450:w-80 custom-450:h-80'>
                {board.map((row, rowIndex) => (
                    <div key={rowIndex} className='flex'>
                        {row.map((square, squareIndex) => (
                            <div
                                key={squareIndex}
                                className={`w-12 h-12 ${getBgColor(square,rowIndex,squareIndex)} custom-450:w-[2.5rem] custom-450:h-[2.5rem] `}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDrop(e,{ row: rowIndex, col: squareIndex })}
                                onClick={() =>{
                                    console.log(square);
                                    if(draggedPiece && (square === null)){
                                        console.log("square cli");
                                        handleSquareClick({row:rowIndex, col:squareIndex})
                                    }else if(square !== null && square.color === playerRole){
                                        console.log(draggedPiece)
                                        console.log("piececlick",square)
                                        handlePieceClick(square,{row:rowIndex,col:squareIndex})
                                        console.log(square);
                                    }else{
                                        setDraggedPiece(null);
                                    }
                                }}
                            >
                                {square && (
                                    <span
                                        draggable={playerRole === square.color}
                                        onDragStart={(e) => handleDragStart(e, square, { row: rowIndex, col: squareIndex })}
                                        className={`text-3xl flex items-center justify-center ${(square.color === 'w') ? 'text-zinc-400' : 'text-black'} `}
                                    >
                                        {getPieceUnicode(square)}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}

export default ChessBoard;
